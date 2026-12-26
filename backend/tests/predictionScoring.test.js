import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculatePredictionPoints,
  computePredictionWindow,
  getBucketForRuns,
  isValidBucket,
  summarizeCompletedOverFromBalls,
} from '../src/services/predictionScoring.js';

describe('Prediction buckets & validation', () => {
  it('validates allowed buckets only', () => {
    assert.equal(isValidBucket('0-5'), true);
    assert.equal(isValidBucket('6-10'), true);
    assert.equal(isValidBucket('11+'), true);
    assert.equal(isValidBucket('0-6'), false);
    assert.equal(isValidBucket(''), false);
    assert.equal(isValidBucket(null), false);
  });

  it('maps runs to correct buckets', () => {
    assert.equal(getBucketForRuns(0), '0-5');
    assert.equal(getBucketForRuns(5), '0-5');
    assert.equal(getBucketForRuns(6), '6-10');
    assert.equal(getBucketForRuns(10), '6-10');
    assert.equal(getBucketForRuns(11), '11+');
    assert.equal(getBucketForRuns(24), '11+');
  });
});

describe('Prediction scoring engine (10 / 3 / 0 points)', () => {
  it('scores actual=8 accurately across all buckets', () => {
    assert.deepEqual(calculatePredictionPoints('0-5', 8), {
      actualRuns: 8,
      actualBucket: '6-10',
      awardedPoints: 3,
      outcome: 'adjacent',
    });
    assert.deepEqual(calculatePredictionPoints('6-10', 8), {
      actualRuns: 8,
      actualBucket: '6-10',
      awardedPoints: 10,
      outcome: 'exact',
    });
    assert.deepEqual(calculatePredictionPoints('11+', 8), {
      actualRuns: 8,
      actualBucket: '6-10',
      awardedPoints: 3,
      outcome: 'adjacent',
    });
  });

  it('scores actual=15 accurately across all buckets', () => {
    assert.equal(calculatePredictionPoints('0-5', 15).awardedPoints, 0);
    assert.equal(calculatePredictionPoints('6-10', 15).awardedPoints, 3);
    assert.equal(calculatePredictionPoints('11+', 15).awardedPoints, 10);
  });

  it('scores actual=3 accurately across all buckets', () => {
    assert.equal(calculatePredictionPoints('0-5', 3).awardedPoints, 10);
    assert.equal(calculatePredictionPoints('6-10', 3).awardedPoints, 3);
    assert.equal(calculatePredictionPoints('11+', 3).awardedPoints, 0);
  });

  it('rejects invalid bucket values', () => {
    assert.throws(() => calculatePredictionPoints('invalid', 8));
  });
});

describe('Over completion & locking rules', () => {
  it('counts extras in total runs and requires 6 LEGAL deliveries', () => {
    const balls = [
      { isLegalBall: false, totalRuns: 1 }, // wide
      { isLegalBall: true, totalRuns: 0 },
      { isLegalBall: false, totalRuns: 5 }, // no-ball + 4
      { isLegalBall: true, totalRuns: 1 }, // bye
      { isLegalBall: true, totalRuns: 2 },
      { isLegalBall: true, totalRuns: 0 },
      { isLegalBall: true, totalRuns: 1 }, // leg-bye
    ];
    // Only 5 legal balls so far!
    const partial = summarizeCompletedOverFromBalls(balls);
    assert.equal(partial.legalBalls, 5);
    assert.equal(partial.totalRuns, 10);
    assert.equal(partial.isComplete, false);

    // 6th legal ball completes the over
    const complete = summarizeCompletedOverFromBalls([
      ...balls,
      { isLegalBall: true, totalRuns: 2 },
    ]);
    assert.equal(complete.legalBalls, 6);
    assert.equal(complete.totalRuns, 12);
    assert.equal(complete.actualBucket, '11+');
    assert.equal(complete.isComplete, true);
  });

  it('opens Over 11 after 10.0, locks immediately on illegal first delivery, and opens Over 12', () => {
    const open = computePredictionWindow({
      legalBalls: 60,
      maxOvers: 20,
      inningsStatus: 'in_progress',
      hasDeliveryInCurrentOver: false,
    });
    assert.equal(open.nextOpenOverNumber, 11);
    assert.equal(open.activeOverLocked, false);
    assert.equal(open.canPredict, true);

    // First ball of Over 11 is a WIDE -> legalBalls still 60, but hasDeliveryInCurrentOver = true!
    const lockedByWide = computePredictionWindow({
      legalBalls: 60,
      maxOvers: 20,
      inningsStatus: 'in_progress',
      hasDeliveryInCurrentOver: true,
    });
    assert.equal(lockedByWide.activeOverNumber, 11);
    assert.equal(lockedByWide.activeOverLocked, true);
    assert.equal(lockedByWide.nextOpenOverNumber, 12);
    assert.equal(lockedByWide.canPredict, true);
  });

  it('disables predictions during final over and after innings completion', () => {
    const finalOverStarted = computePredictionWindow({
      legalBalls: 115, // 19.1 overs
      maxOvers: 20,
      inningsStatus: 'in_progress',
      hasDeliveryInCurrentOver: true,
    });
    assert.equal(finalOverStarted.canPredict, false);
    assert.equal(finalOverStarted.nextOpenOverNumber, null);

    const completed = computePredictionWindow({
      legalBalls: 120,
      maxOvers: 20,
      inningsStatus: 'completed',
      hasDeliveryInCurrentOver: false,
    });
    assert.equal(completed.canPredict, false);
  });
});
