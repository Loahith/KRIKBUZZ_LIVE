import crypto from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { env } from '../config/env.js';
import { Ball } from '../models/Ball.js';
import { Match } from '../models/Match.js';

const MATCH_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const MAX_CONNECTIONS = 250;
const REPLAY_BATCH_LIMIT = 500;
const MAX_REPLAY_BUFFER = 200;
const MAX_BUFFERED_BYTES = 1024 * 1024; // 1 MB slow-client guard
const HEARTBEAT_INTERVAL_MS = 25000;

function safeSend(ws, payload) {
  if (ws.readyState !== WebSocket.OPEN) {
    return false;
  }
  if (ws.bufferedAmount > MAX_BUFFERED_BYTES) {
    return false;
  }
  ws.send(JSON.stringify(payload));
  return true;
}

function formatBallFrame(matchId, ball, matchSummary = null) {
  const seq = ball.sequenceNumber ?? ball.seq;
  return {
    type: 'ball',
    matchId,
    seq,
    data: {
      sequenceNumber: seq,
      innings: ball.innings,
      overNumber: ball.overNumber,
      legalBallNumber: ball.legalBallNumber,
      displayBall: ball.displayBall,
      isLegalBall: ball.isLegalBall,
      batter: ball.batter,
      bowler: ball.bowler,
      batterRuns: ball.batterRuns,
      extras: ball.extras,
      extraType: ball.extraType,
      extrasBreakdown: ball.extrasBreakdown,
      totalRuns: ball.totalRuns,
      wicket: Boolean(ball.wicket),
      wicketType: ball.wicketType,
      batterOut: ball.batterOut,
      fielder: ball.fielder,
      dismissal: ball.dismissal,
      deliveryType: ball.deliveryType,
      label: ball.label || ball.deliveryType,
      commentary: ball.commentary || '',
    },
    ...(matchSummary ? { match: matchSummary } : {}),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Dedicated WebSocket broadcaster with:
 * - matchId-scoped subscriptions
 * - zero-race replay buffering between historical DB replay and live broadcasts
 * - heartbeat ping/pong dead-socket cleanup
 * - Origin validation, connection limits, and slow-client protection
 */
export class WsBroadcaster {
  constructor({
    matchExistsFn = (matchId) => Match.exists({ matchId }),
    getBallsSinceFn = async (matchId, since, limit = REPLAY_BATCH_LIMIT) => {
      const safeLimit = Math.min(REPLAY_BATCH_LIMIT, Math.max(1, Number(limit) || REPLAY_BATCH_LIMIT));
      if (since === 0) {
        const recent = await Ball.find({ matchId })
          .sort({ sequenceNumber: -1 })
          .limit(120)
          .lean();
        return recent.reverse();
      }
      return Ball.find({ matchId, sequenceNumber: { $gt: since } })
        .sort({ sequenceNumber: 1 })
        .limit(safeLimit)
        .lean();
    },
    allowedOrigins = env.corsOrigins,
    maxConnections = MAX_CONNECTIONS,
    heartbeatIntervalMs = HEARTBEAT_INTERVAL_MS,
  } = {}) {
    this.wss = null;
    this.subscriptions = new Map(); // matchId -> Set<clientMeta>
    this.clients = new Set(); // Set<clientMeta>
    this.heartbeatTimer = null;
    this.matchExistsFn = matchExistsFn;
    this.getBallsSinceFn = getBallsSinceFn;
    this.allowedOrigins = allowedOrigins;
    this.maxConnections = maxConnections;
    this.heartbeatIntervalMs = heartbeatIntervalMs;
  }

  attach(httpServer) {
    if (this.wss) {
      return;
    }

    this.wss = new WebSocketServer({
      server: httpServer,
      path: '/ws',
      maxPayload: 4 * 1024, // 4 KB inbound cap
      verifyClient: ({ origin }, done) => {
        if (!origin || this.allowedOrigins.includes(origin)) {
          return done(true);
        }
        return done(false, 403, 'Origin not allowed');
      },
    });

    this.wss.on('connection', (ws, req) => {
      this.handleConnection(ws, req);
    });

    this.heartbeatTimer = setInterval(() => {
      this.runHeartbeat();
    }, this.heartbeatIntervalMs);

    console.log('[ws] WebSocket server attached at /ws');
  }

  runHeartbeat() {
    for (const client of this.clients) {
      if (!client.isAlive) {
        console.log(`[ws] Terminating inactive client ${client.id}`);
        client.ws.terminate();
        this.cleanupClient(client);
        continue;
      }
      client.isAlive = false;
      try {
        client.ws.ping();
      } catch {
        this.cleanupClient(client);
      }
    }
  }

  registerSubscription(matchId, client) {
    if (!this.subscriptions.has(matchId)) {
      this.subscriptions.set(matchId, new Set());
    }
    this.subscriptions.get(matchId).add(client);
    this.clients.add(client);
  }

  cleanupClient(client) {
    this.clients.delete(client);
    const group = this.subscriptions.get(client.matchId);
    if (group) {
      group.delete(client);
      if (group.size === 0) {
        this.subscriptions.delete(client.matchId);
      }
    }
  }

  async handleConnection(ws, req) {
    if (this.clients.size >= this.maxConnections) {
      safeSend(ws, { type: 'error', message: 'Server connection limit reached.' });
      ws.close(1013, 'Server busy');
      return;
    }

    let url;
    try {
      url = new URL(req.url || '/ws', 'http://localhost');
    } catch {
      safeSend(ws, { type: 'error', message: 'Invalid connection URL.' });
      ws.close(1008, 'Invalid URL');
      return;
    }

    const matchId = (url.searchParams.get('matchId') || '').trim();
    const sinceParam = url.searchParams.get('since');
    const since = sinceParam === null ? 0 : Number(sinceParam);

    if (!MATCH_ID_REGEX.test(matchId)) {
      safeSend(ws, { type: 'error', message: 'Invalid matchId parameter.' });
      ws.close(1008, 'Invalid matchId');
      return;
    }

    if (!Number.isInteger(since) || since < 0) {
      safeSend(ws, {
        type: 'error',
        message: 'Query parameter "since" must be a non-negative integer.',
      });
      ws.close(1008, 'Invalid since');
      return;
    }

    try {
      const exists = await this.matchExistsFn(matchId);
      if (!exists) {
        safeSend(ws, { type: 'error', message: 'Match not found.' });
        ws.close(1008, 'Match not found');
        return;
      }
    } catch {
      safeSend(ws, { type: 'error', message: 'Unable to validate match.' });
      ws.close(1011, 'Internal error');
      return;
    }

    const client = {
      id: `ws-${crypto.randomBytes(4).toString('hex')}`,
      ws,
      matchId,
      isAlive: true,
      isReplaying: true,
      lastSentSeq: since,
      replayBuffer: [],
    };

    // Subscribe BEFORE fetching missed deliveries so live events arriving
    // mid-replay are buffered rather than lost.
    this.registerSubscription(matchId, client);

    ws.on('pong', () => {
      client.isAlive = true;
    });

    ws.on('message', (raw) => {
      this.handleInboundMessage(client, raw);
    });

    ws.on('close', () => {
      this.cleanupClient(client);
    });

    ws.on('error', () => {
      this.cleanupClient(client);
    });

    // Notify client connection is established.
    safeSend(ws, {
      type: 'connected',
      matchId,
      since,
      clientId: client.id,
      timestamp: new Date().toISOString(),
    });

    // Multi-batch paginated historical replay + atomic buffer drain.
    // Preserves the 500-delivery batch limit and stays in replay mode until fully caught up.
    try {
      let replayedCount = 0;
      let batches = 0;

      while (ws.readyState === WebSocket.OPEN) {
        const missedBalls = await this.getBallsSinceFn(
          matchId,
          client.lastSentSeq,
          REPLAY_BATCH_LIMIT
        );

        if (!Array.isArray(missedBalls) || missedBalls.length === 0) {
          break;
        }

        batches += 1;
        let sentInBatch = 0;

        for (const ball of missedBalls) {
          if (ws.readyState !== WebSocket.OPEN) {
            break;
          }
          const seq = ball.sequenceNumber ?? ball.seq;
          if (seq > client.lastSentSeq) {
            safeSend(ws, formatBallFrame(matchId, ball));
            client.lastSentSeq = seq;
            replayedCount += 1;
            sentInBatch += 1;
          }
        }

        // Prevent infinite loop if a batch contained only already-sent/duplicate sequences
        // or if this was a fresh since===0 snapshot or final partial batch.
        if (
          since === 0 ||
          sentInBatch === 0 ||
          missedBalls.length < REPLAY_BATCH_LIMIT
        ) {
          break;
        }

        // Yield between large replay batches so live event loop stays responsive.
        await new Promise((resolve) => setImmediate(resolve));
      }

      if (ws.readyState !== WebSocket.OPEN) {
        client.replayBuffer = [];
        client.isReplaying = false;
        this.cleanupClient(client);
        return;
      }

      // Send replay_complete before flushing buffered live events.
      safeSend(ws, {
        type: 'replay_complete',
        matchId,
        lastReplayedSeq: client.lastSentSeq,
        replayedCount,
        batches,
        timestamp: new Date().toISOString(),
      });

      // Drain any live events buffered during multi-batch replay in ascending order without duplicates.
      const pending = client.replayBuffer.sort((a, b) => a.seq - b.seq);
      client.replayBuffer = [];

      for (const frame of pending) {
        if (ws.readyState !== WebSocket.OPEN) {
          break;
        }
        if (frame.seq > client.lastSentSeq) {
          safeSend(ws, frame);
          client.lastSentSeq = frame.seq;
        }
      }

      client.isReplaying = false;
    } catch {
      client.replayBuffer = [];
      safeSend(ws, {
        type: 'error',
        message: 'Failed to replay missed deliveries.',
      });
      client.isReplaying = false;
    }
  }

  handleInboundMessage(client, raw) {
    let message;
    try {
      message = JSON.parse(String(raw));
    } catch {
      safeSend(client.ws, {
        type: 'error',
        message: 'Malformed JSON message.',
      });
      return;
    }

    if (!message || typeof message !== 'object') {
      safeSend(client.ws, {
        type: 'error',
        message: 'Invalid message payload.',
      });
      return;
    }

    if (message.type === 'ping') {
      client.isAlive = true;
      safeSend(client.ws, {
        type: 'pong',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // Clients are strictly read-only subscribers.
    safeSend(client.ws, {
      type: 'error',
      message: 'Unsupported or unauthorized client message type.',
    });
  }

  /**
   * Broadcast a PERSISTED delivery to all subscribers of `matchId`.
   * Must ONLY be called after MongoDB persistence succeeds.
   */
  broadcastBall(matchId, ballDoc, matchSummary = null) {
    const group = this.subscriptions.get(matchId);
    if (!group || group.size === 0) {
      return 0;
    }

    const frame = formatBallFrame(matchId, ballDoc, matchSummary);
    let sentCount = 0;

    for (const client of group) {
      if (client.ws.readyState !== WebSocket.OPEN) {
        this.cleanupClient(client);
        continue;
      }

      if (client.ws.bufferedAmount > MAX_BUFFERED_BYTES) {
        console.warn(`[ws] Dropping slow client ${client.id} (bufferedAmount=${client.ws.bufferedAmount})`);
        client.ws.terminate();
        this.cleanupClient(client);
        continue;
      }

      if (client.isReplaying) {
        if (client.replayBuffer.length < MAX_REPLAY_BUFFER) {
          client.replayBuffer.push(frame);
        } else {
          // Force client reconnect/replay if buffer ever overflows.
          client.ws.close(1013, 'Buffer overflow; reconnect to replay');
          this.cleanupClient(client);
        }
        continue;
      }

      if (frame.seq > client.lastSentSeq) {
        const ok = safeSend(client.ws, frame);
        if (ok) {
          client.lastSentSeq = frame.seq;
          sentCount += 1;
        }
      }
    }

    return sentCount;
  }

  broadcastEvent(matchId, payload) {
    const group = this.subscriptions.get(matchId);
    if (!group || group.size === 0) {
      return 0;
    }

    const message = {
      ...payload,
      matchId,
      timestamp: new Date().toISOString(),
    };

    let sentCount = 0;
    for (const client of group) {
      if (client.ws.readyState !== WebSocket.OPEN) {
        this.cleanupClient(client);
        continue;
      }
      if (client.ws.bufferedAmount > MAX_BUFFERED_BYTES) {
        client.ws.terminate();
        this.cleanupClient(client);
        continue;
      }
      if (safeSend(client.ws, message)) {
        sentCount += 1;
      }
    }
    return sentCount;
  }

  getStats() {
    return {
      totalClients: this.clients.size,
      matches: Object.fromEntries(
        Array.from(this.subscriptions.entries()).map(([id, set]) => [id, set.size])
      ),
    };
  }

  shutdown() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    for (const client of this.clients) {
      try {
        client.ws.close(1001, 'Server shutting down');
      } catch {
        // Ignore close errors during shutdown.
      }
    }
    this.clients.clear();
    this.subscriptions.clear();
    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }
    console.log('[ws] WebSocket broadcaster shut down cleanly.');
  }
}

export const wsBroadcaster = new WsBroadcaster();
