import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../middleware/authMiddleware.js';
import { Match } from '../models/Match.js';
import { Prediction } from '../models/Prediction.js';
import { computePredictionWindow, isValidBucket } from '../services/predictionScoring.js';
import {
  getLeaderboardForMatch,
  getPredictionAggregates,
  hasDeliveryInOver,
} from '../services/predictionService.js';

const router = Router();

const predictionRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many prediction requests. Please slow down.',
  },
});

function formatPrediction(doc) {
  return {
    id: String(doc._id),
    matchId: doc.matchId,
    cycleNumber: doc.cycleNumber,
    innings: doc.innings,
    overNumber: doc.overNumber,
    selectedBucket: doc.selectedBucket,
    status: doc.status,
    actualRuns: doc.actualRuns,
    actualBucket: doc.actualBucket,
    awardedPoints: doc.awardedPoints,
    lockedAt: doc.lockedAt,
    scoredAt: doc.scoredAt,
    createdAt: doc.createdAt,
  };
}

/**
 * POST /api/matches/:id/predictions
 * Submit a single free entertainment prediction for an upcoming open over.
 */
router.post('/:id/predictions', authenticate, predictionRateLimiter, async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const innings = Number(req.body?.innings);
    const overNumber = Number(req.body?.over ?? req.body?.overNumber);
    const bucket = req.body?.bucket ?? req.body?.selectedBucket;

    if (![1, 2].includes(innings)) {
      return res.status(400).json({ message: 'innings must be 1 or 2.' });
    }
    if (!Number.isInteger(overNumber) || overNumber < 1) {
      return res.status(400).json({ message: 'over must be a positive integer.' });
    }
    if (!isValidBucket(bucket)) {
      return res.status(400).json({
        message: 'bucket must be one of "0-5", "6-10", or "11+".',
      });
    }

    const match = await Match.findOne({ matchId }).lean();
    if (!match) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    const cycleNumber = match.cycleNumber || 1;
    if (innings !== match.innings || match.inningsStatus === 'completed') {
      return res.status(403).json({
        message: 'Predictions are closed for this innings.',
      });
    }

    if (overNumber > match.maxOvers) {
      return res.status(400).json({
        message: `over cannot exceed ${match.maxOvers}.`,
      });
    }

    // Lock check: if ANY delivery (including wide/no-ball) has occurred in this over, reject with 403.
    const activeOverNumber = Math.floor(match.legalBalls / 6) + 1;
    if (overNumber < activeOverNumber) {
      return res.status(403).json({
        message: `Over ${overNumber} has already been completed or locked.`,
      });
    }

    if (overNumber === activeOverNumber) {
      const started = await hasDeliveryInOver({
        matchId,
        cycleNumber,
        innings,
        overNumber,
      });
      if (started || match.legalBalls % 6 > 0) {
        return res.status(403).json({
          message: `Over ${overNumber} is locked because its first delivery has been bowled.`,
        });
      }
    }

    // Never trust userId from the request body — always use authenticated JWT user.
    const existing = await Prediction.findOne({
      matchId,
      cycleNumber,
      userId: req.user._id,
      innings,
      overNumber,
    });

    if (existing) {
      return res.status(409).json({
        message: `You already submitted a prediction for Innings ${innings}, Over ${overNumber}.`,
      });
    }

    const prediction = await Prediction.create({
      matchId,
      cycleNumber,
      userId: req.user._id,
      innings,
      overNumber,
      selectedBucket: bucket,
      status: 'OPEN',
    });

    return res.status(201).json({
      success: true,
      prediction: formatPrediction(prediction),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/matches/:id/predictions/me?innings=1&over=11
 * Returns the authenticated user's prediction(s) for this match.
 */
router.get('/:id/predictions/me', authenticate, async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const match = await Match.findOne({ matchId }).lean();
    if (!match) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    const cycleNumber = match.cycleNumber || 1;
    const hasFilter = req.query.innings !== undefined && req.query.over !== undefined;

    if (hasFilter) {
      const innings = Number(req.query.innings);
      const overNumber = Number(req.query.over);
      if (![1, 2].includes(innings) || !Number.isInteger(overNumber) || overNumber < 1) {
        return res.status(400).json({ message: 'Invalid innings or over query parameter.' });
      }

      const pred = await Prediction.findOne({
        matchId,
        cycleNumber,
        userId: req.user._id,
        innings,
        overNumber,
      }).lean();

      if (!pred) {
        return res.status(404).json({ message: 'Prediction not found.' });
      }

      return res.status(200).json({ prediction: formatPrediction(pred) });
    }

    const history = await Prediction.find({
      matchId,
      cycleNumber,
      userId: req.user._id,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return res.status(200).json({
      predictions: history.map(formatPrediction),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/matches/:id/predictions/status
 * Returns current prediction window, lock status, and the authenticated user's prediction for it.
 */
router.get('/:id/predictions/status', authenticate, async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const match = await Match.findOne({ matchId }).lean();
    if (!match) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    const cycleNumber = match.cycleNumber || 1;
    const activeOverNumber = Math.floor(match.legalBalls / 6) + 1;
    const started = await hasDeliveryInOver({
      matchId,
      cycleNumber,
      innings: match.innings,
      overNumber: activeOverNumber,
    });

    const windowInfo = computePredictionWindow({
      legalBalls: match.legalBalls,
      maxOvers: match.maxOvers,
      inningsStatus: match.inningsStatus,
      hasDeliveryInCurrentOver: started,
    });

    const targetOver = windowInfo.nextOpenOverNumber;
    const [userPrediction, latestScored] = await Promise.all([
      targetOver
        ? Prediction.findOne({
            matchId,
            cycleNumber,
            userId: req.user._id,
            innings: match.innings,
            overNumber: targetOver,
          }).lean()
        : null,
      Prediction.findOne({
        matchId,
        cycleNumber,
        userId: req.user._id,
        status: 'SCORED',
      })
        .sort({ scoredAt: -1 })
        .lean(),
    ]);

    return res.status(200).json({
      matchId,
      cycleNumber,
      currentInnings: match.innings,
      currentOver: match.currentOver,
      legalBalls: match.legalBalls,
      nextPredictionOver: targetOver,
      activeOverNumber: windowInfo.activeOverNumber,
      activeOverLocked: windowInfo.activeOverLocked,
      canPredict: windowInfo.canPredict,
      statusReason: windowInfo.statusReason,
      userPrediction: userPrediction ? formatPrediction(userPrediction) : null,
      latestScoredPrediction: latestScored ? formatPrediction(latestScored) : null,
      isScored: Boolean(latestScored),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/matches/:id/predictions
 * Returns aggregate bucket distribution only (no private user records exposed).
 */
router.get('/:id/predictions', async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const match = await Match.findOne({ matchId }).lean();
    if (!match) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    const aggregates = await getPredictionAggregates({
      matchId,
      cycleNumber: match.cycleNumber || 1,
      innings: req.query.innings !== undefined ? Number(req.query.innings) : match.innings,
      overNumber: req.query.over !== undefined ? Number(req.query.over) : undefined,
    });

    return res.status(200).json({
      matchId,
      ...aggregates,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/matches/:id/leaderboard
 * Returns live ranked leaderboard computed from SCORED predictions.
 */
router.get('/:id/leaderboard', async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const match = await Match.findOne({ matchId }).lean();
    if (!match) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    const leaderboard = await getLeaderboardForMatch(matchId);

    return res.status(200).json({
      matchId,
      count: leaderboard.length,
      leaderboard,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
