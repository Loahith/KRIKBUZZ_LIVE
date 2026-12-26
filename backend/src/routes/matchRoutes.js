import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';
import { Ball } from '../models/Ball.js';
import { Match } from '../models/Match.js';
import { SimulatorState } from '../models/SimulatorState.js';
import { matchSimulator } from '../services/matchSimulator.js';

const router = Router();

function formatMatchSummary(doc) {
  return {
    id: doc.matchId,
    matchId: doc.matchId,
    cycleNumber: doc.cycleNumber || 1,
    format: doc.format,
    series: doc.series,
    venue: doc.venue,
    toss: doc.toss,
    innings: doc.innings,
    maxOvers: doc.maxOvers,
    maxWickets: doc.maxWickets,
    target: doc.target,
    firstInningsSummary: doc.firstInningsSummary,
    teamA: doc.teamA,
    teamB: doc.teamB,
    battingTeam: doc.battingTeam,
    bowlingTeam: doc.bowlingTeam,
    totalRuns: doc.totalRuns,
    wickets: doc.wickets,
    legalBalls: doc.legalBalls,
    currentOver: doc.currentOver,
    runRate: doc.runRate,
    score: {
      runs: doc.totalRuns,
      wickets: doc.wickets,
      legalBalls: doc.legalBalls,
      overs: doc.currentOver,
      runRate: doc.runRate,
    },
    striker: doc.striker,
    nonStriker: doc.nonStriker,
    currentBowler: doc.currentBowler,
    battingOrder: doc.battingOrder,
    availableBowlers: doc.availableBowlers,
    extras: doc.extras,
    batters: doc.batters,
    bowlers: doc.bowlers,
    fallOfWickets: doc.fallOfWickets,
    latestBall: doc.latestBall,
    status: doc.status,
    inningsStatus: doc.inningsStatus,
    inningsResult: doc.inningsResult,
    lastSequenceNumber: doc.lastSequenceNumber,
    simulatorStatus: doc.simulatorStatus,
    updatedAt: doc.updatedAt,
  };
}

/**
 * GET /api/matches
 * Returns persisted matches from MongoDB.
 */
router.get('/', async (_req, res, next) => {
  try {
    const matches = await Match.find().sort({ updatedAt: -1 }).lean();
    return res.status(200).json({
      matches: matches.map(formatMatchSummary),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/matches/:id
 * Returns the latest persisted scoreboard and match information.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const doc = await Match.findOne({ matchId: req.params.id }).lean();
    if (!doc) {
      return res.status(404).json({ message: 'Match not found.' });
    }
    const simState = await SimulatorState.findOne({ matchId: req.params.id })
      .select('simulatorStatus lastSequenceNumber lastTickAt cycleNumber')
      .lean();

    return res.status(200).json({
      match: formatMatchSummary(doc),
      simulator: simState || null,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/matches/:id/balls?since=:seq&limit=:limit
 * Returns ordered deliveries strictly after `since` in ascending sequence order.
 */
router.get('/:id/balls', async (req, res, next) => {
  try {
    const sinceRaw = req.query.since;
    const since = sinceRaw === undefined ? 0 : Number(sinceRaw);

    if (!Number.isFinite(since) || since < 0) {
      return res.status(400).json({
        message: 'Query parameter "since" must be a non-negative integer.',
      });
    }

    const limitRaw = req.query.limit;
    const limit =
      limitRaw === undefined
        ? 200
        : Math.min(500, Math.max(1, Math.floor(Number(limitRaw) || 200)));

    const matchExists = await Match.exists({ matchId: req.params.id });
    if (!matchExists) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    const balls = await Ball.find({
      matchId: req.params.id,
      sequenceNumber: { $gt: Math.floor(since) },
    })
      .sort({ sequenceNumber: 1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      matchId: req.params.id,
      since: Math.floor(since),
      count: balls.length,
      balls: balls.map((ball) => ({
        sequenceNumber: ball.sequenceNumber,
        seq: ball.sequenceNumber,
        cycleNumber: ball.cycleNumber,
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
        wicket: ball.wicket,
        wicketType: ball.wicketType,
        batterOut: ball.batterOut,
        fielder: ball.fielder,
        dismissal: ball.dismissal,
        deliveryType: ball.deliveryType,
        label: ball.label,
        commentary: ball.commentary,
        createdAt: ball.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/matches/:id/simulate
 * Admin-only simulator control endpoint (requires valid JWT + role === 'admin').
 * Supports { action: 'start' | 'pause' | 'tick' }.
 */
router.post(
  '/:id/simulate',
  authenticate,
  authorizeRoles('admin'),
  async (req, res, next) => {
    try {
      if (req.params.id !== matchSimulator.matchId) {
        return res.status(404).json({
          message: `Simulator is only configured for match "${matchSimulator.matchId}".`,
        });
      }

      const action = req.body?.action || 'tick';

      if (action === 'start') {
        const result = await matchSimulator.start();
        return res.status(result.started ? 200 : 409).json({
          ...result,
          simulator: matchSimulator.getStatus(),
        });
      }

      if (action === 'pause') {
        const result = await matchSimulator.pause();
        return res.status(200).json({
          ...result,
          simulator: matchSimulator.getStatus(),
        });
      }

      if (action === 'tick') {
        await matchSimulator.tick();
        const latest = await Match.findOne({ matchId: req.params.id }).lean();
        return res.status(200).json({
          status: 'ok',
          lastSequenceNumber: latest?.lastSequenceNumber || 0,
          score: {
            runs: latest?.totalRuns || 0,
            wickets: latest?.wickets || 0,
            overs: latest?.currentOver || '0.0',
          },
        });
      }

      return res.status(400).json({
        message: 'Invalid action. Use "start", "pause", or "tick".',
      });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
