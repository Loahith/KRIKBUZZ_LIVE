import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  applyDelivery,
  createInitialMatchState,
  INNINGS_STATUS,
} from '../../../frontend/src/services/scoringEngine/index.js';
import {
  DEMO_MATCH_DEFAULTS,
  DEMO_MATCH_ID,
  getSquadForTeam,
  TEAM_AUSTRALIA,
  TEAM_INDIA,
} from '../data/demoMatchConfig.js';
import { Ball } from '../models/Ball.js';
import { Match } from '../models/Match.js';
import { SimulatorState } from '../models/SimulatorState.js';
import { generateRealisticDelivery } from './ballGenerator.js';
import { generateAndBroadcastCommentary } from './commentaryService.js';
import { generateAndBroadcastInningsSummary } from './inningsSummaryService.js';
import {
  handlePersistedDeliveryForPredictions,
  reconcileUnscoredPredictions,
} from './predictionService.js';
import { wsBroadcaster } from './wsBroadcaster.js';

const LEASE_DURATION_MS = 15000;

function resolveExtraType(extras) {
  if (!extras) return null;
  const active = [];
  if (extras.wide > 0) active.push('wide');
  if (extras.noBall > 0) active.push('no_ball');
  if (extras.bye > 0) active.push('bye');
  if (extras.legBye > 0) active.push('leg_bye');
  if (active.length === 0) return null;
  if (active.length > 1) return 'multiple';
  return active[0];
}

function buildEngineStateFromMatchDoc(doc) {
  const battersMap = {};
  for (const b of doc.batters || []) {
    battersMap[b.name] = { ...b.toObject?.() || b };
  }
  const bowlersMap = {};
  for (const bw of doc.bowlers || []) {
    bowlersMap[bw.name] = { ...bw.toObject?.() || bw };
  }

  return {
    id: doc.matchId,
    format: doc.format,
    series: doc.series,
    venue: doc.venue,
    toss: doc.toss,
    innings: doc.innings,
    maxOvers: doc.maxOvers,
    maxWickets: doc.maxWickets,
    target: doc.target,
    status: doc.status,
    inningsStatus: doc.inningsStatus,
    inningsResult: doc.inningsResult,
    battingTeam: { ...doc.battingTeam.toObject?.() || doc.battingTeam },
    bowlingTeam: { ...doc.bowlingTeam.toObject?.() || doc.bowlingTeam },
    battingOrder: [...(doc.battingOrder || [])],
    nextBatterIndex: doc.nextBatterIndex,
    striker: doc.striker,
    nonStriker: doc.nonStriker,
    currentBowler: doc.currentBowler,
    score: {
      runs: doc.totalRuns,
      wickets: doc.wickets,
      legalBalls: doc.legalBalls,
      overs: doc.currentOver,
      runRate: doc.runRate,
    },
    extras: {
      wide: doc.extras?.wide || 0,
      noBall: doc.extras?.noBall || 0,
      bye: doc.extras?.bye || 0,
      legBye: doc.extras?.legBye || 0,
      penalty: doc.extras?.penalty || 0,
      total: doc.extras?.total || 0,
    },
    batters: battersMap,
    bowlers: bowlersMap,
    fallOfWickets: (doc.fallOfWickets || []).map((f) => ({ ...f.toObject?.() || f })),
    balls: [],
    processedSeqs: doc.lastSequenceNumber > 0 ? [doc.lastSequenceNumber] : [],
    latestBall: doc.latestBall
      ? {
          label: doc.latestBall.label,
          type: doc.latestBall.type,
          seq: doc.latestBall.sequenceNumber,
        }
      : null,
  };
}

function createFreshInningsPayload({
  matchId = DEMO_MATCH_ID,
  cycleNumber = 1,
  innings = 1,
  battingTeam,
  bowlingTeam,
  target = null,
  firstInningsSummary = { teamName: '', runs: 0, wickets: 0, overs: '0.0' },
  lastSequenceNumber = 0,
  simulatorStatus = 'running',
}) {
  const battingSquad = getSquadForTeam(battingTeam.shortName);
  const bowlingSquad = getSquadForTeam(bowlingTeam.shortName);

  const initial = createInitialMatchState({
    id: matchId,
    format: DEMO_MATCH_DEFAULTS.format,
    series: DEMO_MATCH_DEFAULTS.series,
    venue: DEMO_MATCH_DEFAULTS.venue,
    toss: DEMO_MATCH_DEFAULTS.toss,
    battingTeam,
    bowlingTeam,
    battingOrder: battingSquad.battingOrder,
    openingBowler: bowlingSquad.bowlers[0],
    innings,
    maxOvers: DEMO_MATCH_DEFAULTS.maxOvers,
    target,
  });

  return {
    matchId,
    cycleNumber,
    format: initial.format,
    series: initial.series,
    venue: initial.venue,
    toss: initial.toss,
    maxOvers: initial.maxOvers,
    maxWickets: initial.maxWickets,
    target,
    firstInningsSummary,
    teamA: TEAM_INDIA,
    teamB: TEAM_AUSTRALIA,
    battingTeam: initial.battingTeam,
    bowlingTeam: initial.bowlingTeam,
    innings,
    totalRuns: 0,
    wickets: 0,
    legalBalls: 0,
    currentOver: '0.0',
    runRate: 0,
    striker: initial.striker,
    nonStriker: initial.nonStriker,
    currentBowler: initial.currentBowler,
    battingOrder: initial.battingOrder,
    nextBatterIndex: 2,
    availableBowlers: bowlingSquad.bowlers,
    extras: initial.extras,
    batters: Object.values(initial.batters),
    bowlers: Object.values(initial.bowlers),
    fallOfWickets: [],
    latestBall: { label: 'READY', type: 'dot', sequenceNumber: lastSequenceNumber },
    status: 'LIVE',
    inningsStatus: INNINGS_STATUS.IN_PROGRESS,
    inningsResult: '',
    lastSequenceNumber,
    simulatorStatus,
  };
}

class MatchSimulatorService {
  constructor() {
    this.instanceId = `sim-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
    this.timer = null;
    this.isTicking = false;
    this.isRunning = false;
    this.matchId = DEMO_MATCH_ID;
    this.intervalMs = DEMO_MATCH_DEFAULTS.intervalMs;
    this.overGapMs = DEMO_MATCH_DEFAULTS.overGapMs;
  }

  scheduleNextTick(delayMs = this.intervalMs) {
    if (!this.isRunning) return;
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => {
      this.tick();
    }, delayMs);
  }

  async ensureDemoMatchExists() {
    let match = await Match.findOne({ matchId: this.matchId });
    const latestBall = await Ball.findOne({ matchId: this.matchId })
      .sort({ sequenceNumber: -1 })
      .select('sequenceNumber');
    const highestBallSeq = latestBall?.sequenceNumber || 0;

    if (!match) {
      const payload = createFreshInningsPayload({
        matchId: this.matchId,
        cycleNumber: 1,
        innings: 1,
        battingTeam: TEAM_INDIA,
        bowlingTeam: TEAM_AUSTRALIA,
        lastSequenceNumber: highestBallSeq,
        simulatorStatus: 'running',
      });
      match = await Match.create(payload);
    } else if (match.lastSequenceNumber < highestBallSeq) {
      // Recover sequence counter if a previous crash left Match slightly behind Ball history.
      match.lastSequenceNumber = highestBallSeq;
      await match.save();
    }

    await SimulatorState.findOneAndUpdate(
      { matchId: this.matchId },
      {
        $setOnInsert: {
          matchId: this.matchId,
          currentInnings: match.innings,
          currentOver: match.currentOver,
          legalBalls: match.legalBalls,
          totalRuns: match.totalRuns,
          wickets: match.wickets,
          striker: match.striker,
          nonStriker: match.nonStriker,
          currentBowler: match.currentBowler,
          lastSequenceNumber: match.lastSequenceNumber,
          cycleNumber: match.cycleNumber || 1,
          simulatorStatus: match.simulatorStatus || 'running',
        },
      },
      { upsert: true, new: true }
    );

    return match;
  }

  /**
   * Acquires or renews a DB-backed lease so multiple backend processes never duplicate balls.
   */
  async acquireLease() {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + LEASE_DURATION_MS);

    const lease = await SimulatorState.findOneAndUpdate(
      {
        matchId: this.matchId,
        $or: [
          { leaseOwner: null },
          { leaseOwner: this.instanceId },
          { leaseExpiresAt: { $lte: now } },
        ],
      },
      {
        $set: {
          leaseOwner: this.instanceId,
          leaseExpiresAt: expiresAt,
          lastTickAt: now,
        },
      },
      { new: true }
    );

    return Boolean(lease);
  }

  async releaseLease() {
    if (mongoose.connection.readyState !== 1) return;
    await SimulatorState.updateOne(
      { matchId: this.matchId, leaseOwner: this.instanceId },
      { $set: { leaseOwner: null, leaseExpiresAt: null } }
    );
  }

  async persistDeliveryWithTransaction({ matchDoc, nextState, recordedBall, nextSeq }) {
    const ballDoc = {
      matchId: this.matchId,
      cycleNumber: matchDoc.cycleNumber || 1,
      sequenceNumber: nextSeq,
      innings: recordedBall.innings,
      overNumber: recordedBall.over,
      legalBallNumber: recordedBall.legalBallNumber,
      displayBall: recordedBall.displayBall,
      isLegalBall: recordedBall.isLegalBall,
      batter: recordedBall.batter,
      bowler: recordedBall.bowler,
      batterRuns: recordedBall.batterRuns,
      extras: recordedBall.extras.total,
      extraType: resolveExtraType(recordedBall.extras),
      extrasBreakdown: {
        wide: recordedBall.extras.wide,
        noBall: recordedBall.extras.noBall,
        bye: recordedBall.extras.bye,
        legBye: recordedBall.extras.legBye,
        penalty: recordedBall.extras.penalty,
      },
      totalRuns: recordedBall.totalRuns,
      wicket: Boolean(recordedBall.wicket),
      wicketType: recordedBall.wicket?.type || null,
      batterOut: recordedBall.wicket?.batterOut || null,
      fielder: recordedBall.wicket?.fielder || null,
      dismissal: recordedBall.wicket?.dismissal || null,
      deliveryType: recordedBall.label,
      label: recordedBall.label,
      commentary: recordedBall.commentary,
    };

    const matchUpdate = {
      innings: nextState.innings,
      totalRuns: nextState.score.runs,
      wickets: nextState.score.wickets,
      legalBalls: nextState.score.legalBalls,
      currentOver: nextState.score.overs,
      runRate: nextState.score.runRate,
      striker: nextState.striker,
      nonStriker: nextState.nonStriker,
      currentBowler: nextState.currentBowler,
      nextBatterIndex: nextState.nextBatterIndex,
      extras: nextState.extras,
      batters: Object.values(nextState.batters),
      bowlers: Object.values(nextState.bowlers),
      fallOfWickets: nextState.fallOfWickets,
      latestBall: {
        label: recordedBall.label,
        type: recordedBall.deliveryType,
        sequenceNumber: nextSeq,
      },
      status: nextState.status,
      inningsStatus: nextState.inningsStatus,
      inningsResult: nextState.inningsResult,
      lastSequenceNumber: nextSeq,
    };

    const simUpdate = {
      currentInnings: nextState.innings,
      currentOver: nextState.score.overs,
      legalBalls: nextState.score.legalBalls,
      totalRuns: nextState.score.runs,
      wickets: nextState.score.wickets,
      striker: nextState.striker,
      nonStriker: nextState.nonStriker,
      currentBowler: nextState.currentBowler,
      lastSequenceNumber: nextSeq,
      lastTickAt: new Date(),
      lastError: '',
    };

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await Ball.create([ballDoc], { session });
        await Match.updateOne({ matchId: this.matchId }, { $set: matchUpdate }, { session });
        await SimulatorState.updateOne(
          { matchId: this.matchId },
          { $set: simUpdate },
          { session }
        );
      });
    } finally {
      await session.endSession();
    }

    // Broadcast strictly AFTER the MongoDB transaction commits.
    wsBroadcaster.broadcastBall(this.matchId, ballDoc, {
      cycleNumber: matchDoc.cycleNumber || 1,
      innings: nextState.innings,
      target: matchDoc.target ?? nextState.target ?? null,
      firstInningsSummary: matchDoc.firstInningsSummary?.toObject?.() || matchDoc.firstInningsSummary,
      totalRuns: nextState.score.runs,
      wickets: nextState.score.wickets,
      legalBalls: nextState.score.legalBalls,
      currentOver: nextState.score.overs,
      runRate: nextState.score.runRate,
      striker: nextState.striker,
      nonStriker: nextState.nonStriker,
      currentBowler: nextState.currentBowler,
      extras: nextState.extras,
      batters: Object.values(nextState.batters),
      bowlers: Object.values(nextState.bowlers),
      fallOfWickets: nextState.fallOfWickets,
      status: nextState.status,
      inningsStatus: nextState.inningsStatus,
      inningsResult: nextState.inningsResult,
      lastSequenceNumber: nextSeq,
      battingTeam: nextState.battingTeam,
      bowlingTeam: nextState.bowlingTeam,
    });

    // Lock the current over on its first delivery and score when 6 legal balls complete.
    try {
      await handlePersistedDeliveryForPredictions({
        matchDoc,
        recordedBall,
        nextState,
      });
    } catch (predErr) {
      console.error(`[predictions] Hook error after seq=${nextSeq}: ${predErr.message}`);
    }

    // Fire-and-forget async AI commentary — never blocks live scoring or WebSocket ball broadcast.
    void generateAndBroadcastCommentary({
      matchId: this.matchId,
      ballDoc,
    });
  }

  /**
   * Transitions seamlessly when an innings or full demo match finishes.
   * Never deletes historical Ball rows and never resets lastSequenceNumber.
   */
  async advanceCompletedInningsOrCycle(matchDoc) {
    const seq = matchDoc.lastSequenceNumber;

    // G2: Async AI innings summary with 3 grounded highlights (never blocks transition).
    void generateAndBroadcastInningsSummary({
      matchId: this.matchId,
      matchDoc,
    });

    if (matchDoc.innings === 1) {
      const nextPayload = createFreshInningsPayload({
        matchId: this.matchId,
        cycleNumber: matchDoc.cycleNumber || 1,
        innings: 2,
        battingTeam: matchDoc.bowlingTeam.toObject?.() || matchDoc.bowlingTeam,
        bowlingTeam: matchDoc.battingTeam.toObject?.() || matchDoc.battingTeam,
        target: matchDoc.totalRuns + 1,
        firstInningsSummary: {
          teamName: matchDoc.battingTeam.name,
          runs: matchDoc.totalRuns,
          wickets: matchDoc.wickets,
          overs: matchDoc.currentOver,
        },
        lastSequenceNumber: seq,
        simulatorStatus: matchDoc.simulatorStatus,
      });

      await Match.updateOne({ matchId: this.matchId }, { $set: nextPayload });
      await SimulatorState.updateOne(
        { matchId: this.matchId },
        {
          $set: {
            currentInnings: 2,
            currentOver: '0.0',
            legalBalls: 0,
            totalRuns: 0,
            wickets: 0,
            striker: nextPayload.striker,
            nonStriker: nextPayload.nonStriker,
            currentBowler: nextPayload.currentBowler,
            lastSequenceNumber: seq,
          },
        }
      );
      console.log(
        `[simulator] Innings 2 started for "${this.matchId}" — Target ${nextPayload.target} (seq preserved at ${seq})`
      );
      return;
    }

    // Match finished after innings 2 -> start a fresh cycle preserving ALL Ball history & seq.
    const nextCycle = (matchDoc.cycleNumber || 1) + 1;
    const nextPayload = createFreshInningsPayload({
      matchId: this.matchId,
      cycleNumber: nextCycle,
      innings: 1,
      battingTeam: TEAM_INDIA,
      bowlingTeam: TEAM_AUSTRALIA,
      target: null,
      lastSequenceNumber: seq,
      simulatorStatus: matchDoc.simulatorStatus,
    });

    await Match.updateOne({ matchId: this.matchId }, { $set: nextPayload });
    await SimulatorState.updateOne(
      { matchId: this.matchId },
      {
        $set: {
          cycleNumber: nextCycle,
          currentInnings: 1,
          currentOver: '0.0',
          legalBalls: 0,
          totalRuns: 0,
          wickets: 0,
          striker: nextPayload.striker,
          nonStriker: nextPayload.nonStriker,
          currentBowler: nextPayload.currentBowler,
          lastSequenceNumber: seq,
        },
      }
    );
    console.log(
      `[simulator] New demo match cycle #${nextCycle} started (seq preserved at ${seq})`
    );
  }

  async tick() {
    if (this.isTicking) return;
    if (mongoose.connection.readyState !== 1) {
      this.scheduleNextTick(this.intervalMs);
      return;
    }

    this.isTicking = true;
    let nextDelayMs = this.intervalMs;
    try {
      const hasLease = await this.acquireLease();
      if (!hasLease) return;

      const matchDoc = await Match.findOne({ matchId: this.matchId });
      if (!matchDoc || matchDoc.simulatorStatus !== 'running') {
        return;
      }

      if (matchDoc.inningsStatus === INNINGS_STATUS.COMPLETED) {
        await this.advanceCompletedInningsOrCycle(matchDoc);
        nextDelayMs = this.overGapMs;
        return;
      }

      const engineState = buildEngineStateFromMatchDoc(matchDoc);
      const nextSeq = matchDoc.lastSequenceNumber + 1;
      const bowlingSquad = getSquadForTeam(matchDoc.bowlingTeam.shortName);

      const rawDelivery = generateRealisticDelivery({
        seq: nextSeq,
        state: engineState,
        availableBowlers: bowlingSquad.bowlers,
        fielders: bowlingSquad.battingOrder,
      });

      const nextState = applyDelivery(engineState, rawDelivery);
      const recordedBall = nextState.balls.at(-1);

      await this.persistDeliveryWithTransaction({
        matchDoc,
        nextState,
        recordedBall,
        nextSeq,
      });

      const completedOver =
        recordedBall.isLegalBall &&
        nextState.score.legalBalls > 0 &&
        nextState.score.legalBalls % 6 === 0 &&
        nextState.inningsStatus !== INNINGS_STATUS.COMPLETED;

      if (completedOver) {
        nextDelayMs = this.overGapMs;
        console.log(
          `[simulator] seq=${nextSeq} | ${matchDoc.battingTeam.shortName} ${nextState.score.runs}/${nextState.score.wickets} (${nextState.score.overs}) | ${recordedBall.label} — OVER COMPLETE (pausing ${this.overGapMs / 1000}s)`
        );
      } else {
        console.log(
          `[simulator] seq=${nextSeq} | ${matchDoc.battingTeam.shortName} ${nextState.score.runs}/${nextState.score.wickets} (${nextState.score.overs}) | ${recordedBall.label}`
        );
      }
    } catch (error) {
      console.error(`[simulator] Tick error: ${error.message}`);
      try {
        await SimulatorState.updateOne(
          { matchId: this.matchId },
          { $set: { lastError: error.message } }
        );
      } catch {
        // Ignore secondary error while disconnected.
      }
    } finally {
      this.isTicking = false;
      this.scheduleNextTick(nextDelayMs);
    }
  }

  async start() {
    if (this.isRunning) {
      return { started: false, reason: 'Simulator loop already running in this process.' };
    }

    await this.ensureDemoMatchExists();
    try {
      const recovered = await reconcileUnscoredPredictions(this.matchId);
      if (recovered.totalLocked > 0 || recovered.totalScored > 0) {
        console.log(
          `[predictions] Startup recovery: locked=${recovered.totalLocked}, scored=${recovered.totalScored}`
        );
      }
    } catch (err) {
      console.error(`[predictions] Startup recovery error: ${err.message}`);
    }
    await Match.updateOne(
      { matchId: this.matchId },
      { $set: { simulatorStatus: 'running' } }
    );
    await SimulatorState.updateOne(
      { matchId: this.matchId },
      { $set: { simulatorStatus: 'running' } }
    );

    this.isRunning = true;
    this.scheduleNextTick(this.intervalMs);

    console.log(
      `[simulator] Started automatic simulator for "${this.matchId}" (${this.intervalMs}ms/ball, ${this.overGapMs}ms/over gap, instance=${this.instanceId})`
    );
    return {
      started: true,
      instanceId: this.instanceId,
      intervalMs: this.intervalMs,
      overGapMs: this.overGapMs,
    };
  }

  async pause() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
    await Match.updateOne(
      { matchId: this.matchId },
      { $set: { simulatorStatus: 'paused' } }
    );
    await SimulatorState.updateOne(
      { matchId: this.matchId },
      { $set: { simulatorStatus: 'paused', leaseOwner: null, leaseExpiresAt: null } }
    );
    return { status: 'paused' };
  }

  async shutdown() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
    try {
      await this.releaseLease();
      console.log('[simulator] Graceful shutdown complete.');
    } catch {
      // Ignore cleanup error during abrupt disconnect.
    }
  }

  getStatus() {
    return {
      matchId: this.matchId,
      instanceId: this.instanceId,
      isRunning: this.isRunning,
      intervalMs: this.intervalMs,
    };
  }
}

export const matchSimulator = new MatchSimulatorService();
