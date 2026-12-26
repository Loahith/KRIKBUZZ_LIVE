import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LIVE_MATCH_CONFIG, SEED_DELIVERIES } from '../data/liveMatchSeed';
import { useMatchWebSocket } from '../hooks/useMatchWebSocket';
import {
  applyDelivery,
  replayDeliveries,
} from '../services/scoringEngine/index.js';
import { MatchContext } from './matchContextObject';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const DEMO_MATCH_ID = 'demo';

function mapApiBallToUi(ball) {
  const seq = ball.sequenceNumber ?? ball.seq;
  return {
    seq,
    cycleNumber: ball.cycleNumber ?? null,
    innings: ball.innings,
    over: ball.overNumber,
    legalBallNumber: ball.legalBallNumber,
    displayBall: ball.displayBall || `${ball.overNumber}.${ball.legalBallNumber}`,
    isLegalBall: ball.isLegalBall,
    batter: ball.batter,
    bowler: ball.bowler,
    batterRuns: ball.batterRuns,
    extras: {
      wide: ball.extrasBreakdown?.wide || 0,
      noBall: ball.extrasBreakdown?.noBall || 0,
      bye: ball.extrasBreakdown?.bye || 0,
      legBye: ball.extrasBreakdown?.legBye || 0,
      penalty: ball.extrasBreakdown?.penalty || 0,
      total: ball.extras || 0,
    },
    totalRuns: ball.totalRuns,
    wicket: ball.wicket
      ? {
          type: ball.wicketType,
          batterOut: ball.batterOut,
          fielder: ball.fielder,
          dismissal: ball.dismissal,
        }
      : null,
    deliveryType: ball.deliveryType,
    label: ball.label || ball.deliveryType,
    commentary: ball.commentary || '',
  };
}

function mergeApiMatchSummary(prevState, summary, uiBalls) {
  const battersMap = {};
  for (const b of summary.batters || []) {
    battersMap[b.name] = b;
  }
  const bowlersMap = {};
  for (const bw of summary.bowlers || []) {
    bowlersMap[bw.name] = bw;
  }

  return {
    ...prevState,
    id: summary.matchId || prevState.id,
    cycleNumber: summary.cycleNumber || prevState.cycleNumber || 1,
    format: summary.format || prevState.format,
    series: summary.series || prevState.series,
    venue: summary.venue || prevState.venue,
    toss: summary.toss || prevState.toss,
    innings: summary.innings ?? prevState.innings,
    maxOvers: summary.maxOvers ?? prevState.maxOvers,
    maxWickets: summary.maxWickets ?? prevState.maxWickets,
    target: summary.target ?? prevState.target,
    firstInningsSummary: summary.firstInningsSummary || prevState.firstInningsSummary,
    status: summary.status || prevState.status,
    inningsStatus: summary.inningsStatus || prevState.inningsStatus,
    inningsResult: summary.inningsResult ?? prevState.inningsResult ?? '',
    battingTeam: summary.battingTeam || prevState.battingTeam,
    bowlingTeam: summary.bowlingTeam || prevState.bowlingTeam,
    battingOrder: summary.battingOrder || prevState.battingOrder || [],
    striker: summary.striker || prevState.striker,
    nonStriker: summary.nonStriker || prevState.nonStriker,
    currentBowler: summary.currentBowler || prevState.currentBowler,
    score: {
      runs: summary.totalRuns ?? prevState.score.runs,
      wickets: summary.wickets ?? prevState.score.wickets,
      legalBalls: summary.legalBalls ?? prevState.score.legalBalls,
      overs: summary.currentOver ?? prevState.score.overs,
      runRate: summary.runRate ?? prevState.score.runRate,
    },
    extras: summary.extras || prevState.extras,
    batters: Object.keys(battersMap).length > 0 ? battersMap : prevState.batters,
    bowlers: Object.keys(bowlersMap).length > 0 ? bowlersMap : prevState.bowlers,
    fallOfWickets: summary.fallOfWickets || prevState.fallOfWickets || [],
    balls: uiBalls,
    processedSeqs: uiBalls.map((b) => b.seq),
    latestBall: uiBalls.length
      ? {
          label: uiBalls.at(-1).label,
          type: uiBalls.at(-1).deliveryType,
          seq: uiBalls.at(-1).seq,
        }
      : prevState.latestBall,
    lastSequenceNumber: summary.lastSequenceNumber ?? uiBalls.at(-1)?.seq ?? 0,
    simulatorStatus: summary.simulatorStatus || prevState.simulatorStatus || 'running',
  };
}

export function MatchProvider({ children }) {
  const [matchState, setMatchState] = useState(() =>
    replayDeliveries(LIVE_MATCH_CONFIG, SEED_DELIVERIES)
  );
  const [dataSource, setDataSource] = useState('local-seed');
  const [error, setError] = useState('');
  const [availableBowlers, setAvailableBowlers] = useState(
    LIVE_MATCH_CONFIG.availableBowlers
  );
  const [predictionVersion, setPredictionVersion] = useState(0);
  const [leaderboardVersion, setLeaderboardVersion] = useState(0);
  const [lastPredictionEvent, setLastPredictionEvent] = useState(null);
  const [lastChatEvent, setLastChatEvent] = useState(null);
  const [inningsSummary, setInningsSummary] = useState(null);

  const ballsRef = useRef([]);
  const lastSeqRef = useRef(0);
  const lastBallAtRef = useRef(0);
  const currentCycleRef = useRef(null);
  const lastInningsRef = useRef(null);
  const snapshotSeqRef = useRef(0);
  const dataSourceRef = useRef('local-seed');
  const isRecoveringRef = useRef(false);

  const filterBallsForCycle = useCallback((balls, cycleNumber) => {
    if (!cycleNumber) return balls;
    return balls.filter((b) => !b.cycleNumber || b.cycleNumber === cycleNumber);
  }, []);

  const refreshFullMatch = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/matches/${DEMO_MATCH_ID}`);
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.match) return;

      const incomingSeq = Number(data.match.lastSequenceNumber) || 0;

      // Never allow a stale HTTP snapshot to overwrite newer live WebSocket data.
      if (
        dataSourceRef.current === 'api-live' &&
        incomingSeq < snapshotSeqRef.current
      ) {
        return;
      }

      snapshotSeqRef.current = Math.max(snapshotSeqRef.current, incomingSeq);
      dataSourceRef.current = 'api-live';

      const incomingCycle = Number(data.match.cycleNumber) || null;
      const incomingInnings = Number(data.match.innings) || null;
      const cycleChanged =
        (incomingCycle && currentCycleRef.current && incomingCycle > currentCycleRef.current) ||
        (!incomingCycle && lastInningsRef.current === 2 && incomingInnings === 1);

      if (incomingCycle) {
        currentCycleRef.current = Math.max(currentCycleRef.current || 0, incomingCycle);
      }
      if (incomingInnings) {
        lastInningsRef.current = incomingInnings;
      }
      if (cycleChanged) {
        ballsRef.current = filterBallsForCycle(ballsRef.current, currentCycleRef.current);
      } else if (currentCycleRef.current) {
        ballsRef.current = filterBallsForCycle(ballsRef.current, currentCycleRef.current);
      }

      setAvailableBowlers(
        data.match.availableBowlers || LIVE_MATCH_CONFIG.availableBowlers
      );
      setMatchState((prev) => {
        const prevSeq =
          dataSourceRef.current === 'api-live' && prev.id === DEMO_MATCH_ID
            ? prev.lastSequenceNumber || 0
            : 0;
        if (incomingSeq < prevSeq) {
          return prev;
        }
        return mergeApiMatchSummary(prev, data.match, ballsRef.current);
      });
      setDataSource('api-live');
    } catch {
      // Keep displaying latest known state while offline.
    }
  }, [filterBallsForCycle]);

  // Recover any missing sequence gap via GET /api/matches/:id/balls?since=:seq
  const recoverGap = useCallback(
    async (fromSeq) => {
      if (isRecoveringRef.current) return;
      isRecoveringRef.current = true;
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/matches/${DEMO_MATCH_ID}/balls?since=${fromSeq}&limit=200`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.balls) && data.balls.length > 0) {
          const seen = new Set(ballsRef.current.map((b) => b.seq));
          const unique = data.balls
            .map(mapApiBallToUi)
            .filter((b) => !seen.has(b.seq))
            .sort((a, b) => a.seq - b.seq);

          if (unique.length > 0) {
            ballsRef.current = [...ballsRef.current, ...unique].slice(-120);
            lastSeqRef.current = ballsRef.current.at(-1).seq;
          }
        }
        await refreshFullMatch();
      } catch {
        // Reconnect / next ball will retry recovery cleanly.
      } finally {
        isRecoveringRef.current = false;
      }
    },
    [refreshFullMatch]
  );

  // Initial hydration from persisted MongoDB snapshot before/alongside WebSocket replay.
  useEffect(() => {
    refreshFullMatch();
  }, [refreshFullMatch]);

  const handleWsMessage = useCallback(
    (message) => {
      if (!message || typeof message !== 'object') {
        return;
      }

      if (message.type === 'ball' && message.data) {
        const incomingSeq = Number(message.seq);
        if (!Number.isInteger(incomingSeq) || incomingSeq <= 0) {
          return;
        }

        // Ignore duplicate or already-processed sequence numbers.
        if (incomingSeq <= lastSeqRef.current) {
          return;
        }

        // Detect missing sequence gap (e.g., got seq 105 when lastSeq was 103).
        if (lastSeqRef.current > 0 && incomingSeq > lastSeqRef.current + 1) {
          // Immediately apply the authoritative match summary so the top banner NEVER freezes!
          if (message.match) {
            snapshotSeqRef.current = Math.max(snapshotSeqRef.current, incomingSeq);
            dataSourceRef.current = 'api-live';
            setMatchState((prev) =>
              mergeApiMatchSummary(prev, message.match, ballsRef.current)
            );
            setDataSource('api-live');
          }
          recoverGap(lastSeqRef.current);
          lastSeqRef.current = Math.max(lastSeqRef.current, incomingSeq);
          return;
        }

        const uiBall = mapApiBallToUi({
          ...message.data,
          sequenceNumber: incomingSeq,
        });

        const incomingCycle = Number(message.match?.cycleNumber ?? uiBall.cycleNumber) || null;
        const incomingInnings = Number(message.match?.innings ?? uiBall.innings) || null;

        // Ignore replay balls belonging to a previous completed match cycle.
        if (
          incomingCycle &&
          currentCycleRef.current &&
          incomingCycle < currentCycleRef.current
        ) {
          lastSeqRef.current = incomingSeq;
          return;
        }

        const isNewMatchCycle =
          (incomingCycle && currentCycleRef.current && incomingCycle > currentCycleRef.current) ||
          (!incomingCycle && lastInningsRef.current === 2 && incomingInnings === 1);

        if (isNewMatchCycle) {
          // Reset the ball-by-ball table cleanly so the new match starts from 0.1.
          ballsRef.current = [uiBall];
        } else {
          ballsRef.current = [...ballsRef.current, uiBall].slice(-120);
        }

        if (incomingCycle) {
          currentCycleRef.current = Math.max(currentCycleRef.current || 0, incomingCycle);
        }
        if (incomingInnings) {
          lastInningsRef.current = incomingInnings;
        }

        lastSeqRef.current = incomingSeq;
        lastBallAtRef.current = Date.now();

        if (message.match) {
          snapshotSeqRef.current = Math.max(snapshotSeqRef.current, incomingSeq);
          dataSourceRef.current = 'api-live';
          setMatchState((prev) =>
            mergeApiMatchSummary(prev, message.match, ballsRef.current)
          );
          setDataSource('api-live');
        } else {
          // Replay frame without full match summary -> update balls & latestBall;
          // replay_complete triggers a single snapshot sync.
          setMatchState((prev) => ({
            ...prev,
            balls: ballsRef.current,
            processedSeqs: ballsRef.current.map((b) => b.seq),
            latestBall: {
              label: uiBall.label,
              type: uiBall.deliveryType,
              seq: uiBall.seq,
            },
            lastSequenceNumber: incomingSeq,
          }));
        }
        return;
      }

      if (message.type === 'replay_complete') {
        refreshFullMatch();
        return;
      }

      if (
        message.type === 'prediction_open' ||
        message.type === 'prediction_locked' ||
        message.type === 'prediction_scored'
      ) {
        setLastPredictionEvent(message);
        setPredictionVersion((prev) => prev + 1);
        return;
      }

      if (message.type === 'leaderboard_updated') {
        setLeaderboardVersion((prev) => prev + 1);
        return;
      }

      if (
        message.type === 'chat_message' ||
        message.type === 'chat_message_removed'
      ) {
        setLastChatEvent({ ...message, receivedAt: Date.now() });
        return;
      }

      if (message.type === 'innings_summary' && message.data) {
        setInningsSummary(message.data);
        return;
      }

      if (message.type === 'commentary_generated' && message.seq && message.commentary) {
        const targetSeq = Number(message.seq);
        ballsRef.current = ballsRef.current.map((ball) =>
          ball.seq === targetSeq
            ? { ...ball, commentary: message.commentary }
            : ball
        );
        setMatchState((prev) => ({
          ...prev,
          balls: prev.balls.map((ball) =>
            ball.seq === targetSeq
              ? { ...ball, commentary: message.commentary }
              : ball
          ),
        }));
      }
    },
    [recoverGap, refreshFullMatch]
  );

  // Single reusable WebSocket connection shared across LiveScoreBanner, Home, LiveMatch & Scorecard.
  const connectionStatus = useMatchWebSocket({
    matchId: DEMO_MATCH_ID,
    getSince: () => lastSeqRef.current,
    onMessage: handleWsMessage,
  });

  // Safety-net polling:
  // - Every 5s when WebSocket is not CONNECTED.
  // - Staleness check when CONNECTED: if no live ball arrives for 8s (e.g. another
  //   backend instance holds the simulator lease without Redis Pub/Sub), sync from REST
  //   so the scoreboard and LiveScoreBanner never freeze.
  useEffect(() => {
    const pollTimer = setInterval(() => {
      if (connectionStatus !== 'CONNECTED') {
        refreshFullMatch();
        return;
      }
      if (Date.now() - lastBallAtRef.current >= 8000) {
        recoverGap(lastSeqRef.current);
      }
    }, 5000);
    return () => clearInterval(pollTimer);
  }, [connectionStatus, recoverGap, refreshFullMatch]);

  const recordTestDelivery = useCallback((rawDelivery) => {
    setError('');
    setMatchState((prev) => {
      const nextSeq = (prev.processedSeqs.at(-1) || 0) + 1;
      try {
        return applyDelivery(prev, {
          ...rawDelivery,
          seq: nextSeq,
          bowler: rawDelivery.bowler || prev.currentBowler,
        });
      } catch (err) {
        setError(err.message);
        return prev;
      }
    });
  }, []);

  const resetMatch = useCallback(() => {
    setError('');
    if (dataSource === 'api-live') {
      recoverGap(0);
      return;
    }
    setMatchState(replayDeliveries(LIVE_MATCH_CONFIG, SEED_DELIVERIES));
  }, [dataSource, recoverGap]);

  const bannerMatch = useMemo(
    () => ({
      id: matchState.id,
      isSample: dataSource !== 'api-live',
      status: matchState.status,
      format: matchState.format,
      series: matchState.series,
      venue: matchState.venue,
      innings: matchState.innings,
      target: matchState.target,
      firstInningsSummary: matchState.firstInningsSummary,
      battingTeam: matchState.battingTeam,
      bowlingTeam: matchState.bowlingTeam,
      score: {
        runs: matchState.score.runs,
        wickets: matchState.score.wickets,
        overs: matchState.score.overs,
        runRate: matchState.score.runRate,
      },
      latestBall: matchState.latestBall || { label: 'DOT', type: 'dot' },
      summaryNote:
        dataSource === 'api-live'
          ? `Real-time WebSocket • Innings ${matchState.innings} • Seq #${matchState.lastSequenceNumber || 0}`
          : 'Calculated live by the Stage 4 cricket scoring engine (sample data).',
    }),
    [matchState, dataSource]
  );

  const value = useMemo(
    () => ({
      matchState,
      bannerMatch,
      availableBowlers,
      dataSource,
      connectionStatus,
      predictionVersion,
      leaderboardVersion,
      lastPredictionEvent,
      lastChatEvent,
      inningsSummary,
      clearInningsSummary: () => setInningsSummary(null),
      error,
      clearError: () => setError(''),
      recordTestDelivery,
      resetMatch,
    }),
    [
      matchState,
      bannerMatch,
      availableBowlers,
      dataSource,
      connectionStatus,
      predictionVersion,
      leaderboardVersion,
      lastPredictionEvent,
      lastChatEvent,
      inningsSummary,
      error,
      recordTestDelivery,
      resetMatch,
    ]
  );

  return (
    <MatchContext.Provider value={value}>{children}</MatchContext.Provider>
  );
}
