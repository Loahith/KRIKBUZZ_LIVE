import { Ball } from '../models/Ball.js';
import { Prediction } from '../models/Prediction.js';
import {
  calculatePredictionPoints,
  computePredictionWindow,
  summarizeCompletedOverFromBalls,
} from './predictionScoring.js';
import { wsBroadcaster } from './wsBroadcaster.js';

/**
 * Checks whether any delivery (legal OR illegal) has already been persisted
 * for the given 1-based overNumber in the active cycle/innings.
 */
export async function hasDeliveryInOver({ matchId, cycleNumber, innings, overNumber }) {
  const zeroBasedOver = overNumber - 1;
  const exists = await Ball.exists({
    matchId,
    cycleNumber,
    innings,
    overNumber: zeroBasedOver,
  });
  return Boolean(exists);
}

/**
 * Atomically locks all OPEN predictions for the given 1-based over.
 * Broadcasts `prediction_locked` when triggered on the first delivery of an over.
 */
export async function lockOverPredictions({
  matchId,
  cycleNumber,
  innings,
  overNumber,
  broadcastOnZero = false,
}) {
  const now = new Date();
  const result = await Prediction.updateMany(
    {
      matchId,
      cycleNumber,
      innings,
      overNumber,
      status: 'OPEN',
    },
    {
      $set: {
        status: 'LOCKED',
        lockedAt: now,
      },
    }
  );

  if (result.modifiedCount > 0 || broadcastOnZero) {
    wsBroadcaster.broadcastEvent(matchId, {
      type: 'prediction_locked',
      innings,
      overNumber,
      lockedCount: result.modifiedCount,
    });
  }

  return result.modifiedCount;
}

/**
 * Idempotently scores every OPEN/LOCKED prediction for a completed over
 * strictly from persisted MongoDB Ball documents.
 */
export async function scoreCompletedOverPredictions({
  matchId,
  cycleNumber,
  innings,
  overNumber,
  broadcastEvenIfNoPredictions = false,
}) {
  const zeroBasedOver = overNumber - 1;
  const overBalls = await Ball.find({
    matchId,
    cycleNumber,
    innings,
    overNumber: zeroBasedOver,
  })
    .sort({ sequenceNumber: 1 })
    .lean();

  const summary = summarizeCompletedOverFromBalls(overBalls);
  if (!summary.isComplete) {
    return { scoredCount: 0, skipped: true, reason: 'Over not yet completed (fewer than 6 legal balls).' };
  }

  const pendingPredictions = await Prediction.find({
    matchId,
    cycleNumber,
    innings,
    overNumber,
    status: { $in: ['OPEN', 'LOCKED'] },
  }).lean();

  const now = new Date();
  let scoredCount = 0;

  for (const pred of pendingPredictions) {
    const result = calculatePredictionPoints(pred.selectedBucket, summary.totalRuns);

    // Atomic status transition ensures multiple processes can NEVER score the same prediction twice.
    const updated = await Prediction.findOneAndUpdate(
      {
        _id: pred._id,
        status: { $in: ['OPEN', 'LOCKED'] },
      },
      {
        $set: {
          status: 'SCORED',
          actualRuns: result.actualRuns,
          actualBucket: result.actualBucket,
          awardedPoints: result.awardedPoints,
          lockedAt: pred.lockedAt || now,
          scoredAt: now,
        },
      },
      { new: true }
    );

    if (updated) {
      scoredCount += 1;
    }
  }

  if (scoredCount > 0 || broadcastEvenIfNoPredictions) {
    wsBroadcaster.broadcastEvent(matchId, {
      type: 'prediction_scored',
      innings,
      overNumber,
      actualRuns: summary.totalRuns,
      actualBucket: summary.actualBucket,
      scoredCount,
    });
  }

  if (scoredCount > 0) {
    wsBroadcaster.broadcastEvent(matchId, {
      type: 'leaderboard_updated',
    });
  }

  return {
    scoredCount,
    actualRuns: summary.totalRuns,
    actualBucket: summary.actualBucket,
    legalBalls: summary.legalBalls,
  };
}

/**
 * Called by matchSimulator immediately AFTER a delivery transaction commits.
 * 1. Locks the delivery's over on its very first ball (including wide or no-ball).
 * 2. When the over completes (6th legal ball), scores all predictions for that over
 *    and announces `prediction_open` for the next over if available.
 */
export async function handlePersistedDeliveryForPredictions({
  matchDoc,
  recordedBall,
  nextState,
}) {
  const matchId = matchDoc.matchId;
  const cycleNumber = matchDoc.cycleNumber || 1;
  const innings = recordedBall.innings;
  const overNumber = recordedBall.over + 1; // Convert 0-based engine over -> 1-based prediction over

  // Check if this is the very first delivery persisted for this over.
  const priorCount = await Ball.countDocuments({
    matchId,
    cycleNumber,
    innings,
    overNumber: recordedBall.over,
  });

  if (priorCount <= 1) {
    await lockOverPredictions({
      matchId,
      cycleNumber,
      innings,
      overNumber,
      broadcastOnZero: true,
    });
  } else {
    // Safety net in case a prediction slipped in right before lock.
    await lockOverPredictions({
      matchId,
      cycleNumber,
      innings,
      overNumber,
      broadcastOnZero: false,
    });
  }

  if (recordedBall.overCompleted) {
    await scoreCompletedOverPredictions({
      matchId,
      cycleNumber,
      innings,
      overNumber,
      broadcastEvenIfNoPredictions: true,
    });

    const nextWindow = computePredictionWindow({
      legalBalls: nextState.score.legalBalls,
      maxOvers: nextState.maxOvers,
      inningsStatus: nextState.inningsStatus,
      hasDeliveryInCurrentOver: false,
    });

    if (nextWindow.canPredict && nextWindow.nextOpenOverNumber) {
      wsBroadcaster.broadcastEvent(matchId, {
        type: 'prediction_open',
        innings: nextState.innings,
        overNumber: nextWindow.nextOpenOverNumber,
      });
    }
  }
}

/**
 * Restart-recovery sweep: locks started overs and scores any completed overs
 * whose predictions remained OPEN/LOCKED before a backend restart.
 */
export async function reconcileUnscoredPredictions(matchId) {
  const pendingGroups = await Prediction.aggregate([
    {
      $match: {
        matchId,
        status: { $in: ['OPEN', 'LOCKED'] },
      },
    },
    {
      $group: {
        _id: {
          cycleNumber: '$cycleNumber',
          innings: '$innings',
          overNumber: '$overNumber',
        },
      },
    },
  ]);

  let totalLocked = 0;
  let totalScored = 0;

  for (const group of pendingGroups) {
    const { cycleNumber, innings, overNumber } = group._id;
    const started = await hasDeliveryInOver({ matchId, cycleNumber, innings, overNumber });
    if (!started) continue;

    const scoreResult = await scoreCompletedOverPredictions({
      matchId,
      cycleNumber,
      innings,
      overNumber,
      broadcastEvenIfNoPredictions: false,
    });

    if (scoreResult.skipped) {
      totalLocked += await lockOverPredictions({
        matchId,
        cycleNumber,
        innings,
        overNumber,
        broadcastOnZero: false,
      });
    } else {
      totalScored += scoreResult.scoredCount;
    }
  }

  return { totalLocked, totalScored };
}

/**
 * Aggregate bucket distribution only — never exposes other users' private predictions.
 */
export async function getPredictionAggregates({
  matchId,
  cycleNumber,
  innings,
  overNumber,
}) {
  const matchFilter = { matchId };
  if (cycleNumber !== undefined) matchFilter.cycleNumber = Number(cycleNumber);
  if (innings !== undefined) matchFilter.innings = Number(innings);
  if (overNumber !== undefined) matchFilter.overNumber = Number(overNumber);

  const rows = await Prediction.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: '$selectedBucket',
        count: { $sum: 1 },
      },
    },
  ]);

  const counts = { '0-5': 0, '6-10': 0, '11+': 0 };
  let total = 0;
  for (const row of rows) {
    if (Object.hasOwn(counts, row._id)) {
      counts[row._id] = row.count;
      total += row.count;
    }
  }

  return { total, counts };
}

/**
 * Live MongoDB aggregation leaderboard.
 * Never exposes email or password hashes; derives strictly from SCORED predictions.
 */
export async function getLeaderboardForMatch(matchId) {
  const rows = await Prediction.aggregate([
    {
      $match: {
        matchId,
        status: 'SCORED',
      },
    },
    {
      $group: {
        _id: '$userId',
        totalPoints: { $sum: '$awardedPoints' },
        correctPredictions: {
          $sum: {
            $cond: [{ $eq: ['$awardedPoints', 10] }, 1, 0],
          },
        },
        adjacentPredictions: {
          $sum: {
            $cond: [{ $eq: ['$awardedPoints', 3] }, 1, 0],
          },
        },
        totalScored: { $sum: 1 },
      },
    },
    {
      $sort: {
        totalPoints: -1,
        correctPredictions: -1,
        totalScored: 1,
      },
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    {
      $unwind: {
        path: '$user',
        preserveNullAndEmptyArrays: false,
      },
    },
    {
      $lookup: {
        from: 'usersettings',
        localField: '_id',
        foreignField: 'userId',
        as: 'settings',
      },
    },
    {
      $match: {
        $or: [
          { 'settings.0': { $exists: false } },
          { 'settings.0.privacy.showOnLeaderboard': { $ne: false } },
        ],
      },
    },
    {
      $project: {
        _id: 0,
        userId: { $toString: '$_id' },
        name: '$user.name',
        totalPoints: 1,
        correctPredictions: 1,
        adjacentPredictions: 1,
        totalScored: 1,
      },
    },
  ]);

  return rows.map((entry, idx) => ({
    rank: idx + 1,
    ...entry,
  }));
}
