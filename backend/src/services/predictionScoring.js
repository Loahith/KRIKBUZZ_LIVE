/**
 * Pure server-side cricket over-run prediction scoring engine.
 * Free entertainment points only — zero monetary value.
 */

export const BUCKETS = ['0-5', '6-10', '11+'];

const BUCKET_INDEX = {
  '0-5': 0,
  '6-10': 1,
  '11+': 2,
};

export const POINTS_EXACT = 10;
export const POINTS_ADJACENT = 3;
export const POINTS_MISS = 0;

export function isValidBucket(bucket) {
  return typeof bucket === 'string' && Object.hasOwn(BUCKET_INDEX, bucket);
}

export function getBucketForRuns(runs) {
  const safeRuns = Math.max(0, Math.floor(Number(runs) || 0));
  if (safeRuns <= 5) return '0-5';
  if (safeRuns <= 10) return '6-10';
  return '11+';
}

export function calculatePredictionPoints(selectedBucket, actualRuns) {
  if (!isValidBucket(selectedBucket)) {
    throw new Error(`Invalid prediction bucket: ${selectedBucket}`);
  }
  const actualBucket = getBucketForRuns(actualRuns);
  const diff = Math.abs(BUCKET_INDEX[selectedBucket] - BUCKET_INDEX[actualBucket]);

  let awardedPoints = POINTS_MISS;
  let outcome = 'incorrect';

  if (diff === 0) {
    awardedPoints = POINTS_EXACT;
    outcome = 'exact';
  } else if (diff === 1) {
    awardedPoints = POINTS_ADJACENT;
    outcome = 'adjacent';
  }

  return {
    actualRuns: Math.max(0, Math.floor(Number(actualRuns) || 0)),
    actualBucket,
    awardedPoints,
    outcome,
  };
}

/**
 * Given persisted Ball documents for a single completed over (0-based overNumber in Ball model),
 * validates 6 legal balls and computes total runs including all extras (wides, no-balls, byes, leg-byes).
 */
export function summarizeCompletedOverFromBalls(balls = []) {
  const legalBalls = balls.filter((b) => b.isLegalBall).length;
  const totalRuns = balls.reduce((sum, b) => sum + (Number(b.totalRuns) || 0), 0);
  const isComplete = legalBalls >= 6;
  return {
    legalBalls,
    totalRuns,
    actualBucket: getBucketForRuns(totalRuns),
    isComplete,
    ballCount: balls.length,
  };
}

/**
 * Determines which 1-based over is currently open for predictions and whether it is locked.
 *
 * Example:
 * - legalBalls = 60 (10.0 overs, no ball of Over 11 bowled yet) -> nextPredictionOver = 11, locked = false
 * - legalBalls = 60, first wide of Over 11 bowled (overNumber = 10 in Ball model) -> over 11 is LOCKED!
 * - legalBalls = 62 (10.2 overs) -> over 11 is IN PROGRESS (LOCKED), next open prediction over is 12!
 */
export function computePredictionWindow({
  legalBalls,
  maxOvers = 20,
  inningsStatus = 'in_progress',
  hasDeliveryInCurrentOver = false,
}) {
  const safeBalls = Math.max(0, Math.floor(Number(legalBalls) || 0));
  const completedOvers = Math.floor(safeBalls / 6);
  const ballsInCurrentOver = safeBalls % 6;

  // 1-based over currently being bowled (or about to start)
  const activeOverNumber = completedOvers + 1;
  const activeOverStarted = ballsInCurrentOver > 0 || hasDeliveryInCurrentOver;

  if (inningsStatus === 'completed' || completedOvers >= maxOvers) {
    return {
      currentOverNumber: completedOvers,
      activeOverNumber: null,
      activeOverLocked: true,
      nextOpenOverNumber: null,
      canPredict: false,
      statusReason: 'Innings completed',
    };
  }

  // If the first delivery (legal OR illegal) of activeOverNumber has already been bowled,
  // activeOverNumber is LOCKED; fans can predict the upcoming over (activeOverNumber + 1).
  if (activeOverStarted) {
    const nextOver = activeOverNumber + 1;
    const canPredictNext = nextOver <= maxOvers;
    return {
      currentOverNumber: activeOverNumber,
      activeOverNumber,
      activeOverLocked: true,
      nextOpenOverNumber: canPredictNext ? nextOver : null,
      canPredict: canPredictNext,
      statusReason: canPredictNext
        ? `Over ${activeOverNumber} locked — Over ${nextOver} open for predictions`
        : `Final over (Over ${activeOverNumber}) in progress — locked`,
    };
  }

  return {
    currentOverNumber: completedOvers,
    activeOverNumber,
    activeOverLocked: false,
    nextOpenOverNumber: activeOverNumber,
    canPredict: true,
    statusReason: `Over ${activeOverNumber} open — locks on first delivery`,
  };
}
