import { INNINGS_STATUS, WICKET_TYPES } from './constants.js';

const VALID_WICKET_TYPES = new Set(Object.values(WICKET_TYPES));

function assertNonNegativeInt(value, fieldName) {
  if (value === undefined || value === null) {
    return 0;
  }
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${fieldName} must be a non-negative integer.`);
  }
  return value;
}

/**
 * Validates an incoming delivery object against the current match state.
 * Rejects duplicate sequence numbers, completed innings, negative runs, and invalid wickets.
 */
export function validateDelivery(delivery, state) {
  if (!delivery || typeof delivery !== 'object') {
    throw new Error('Delivery must be a valid object.');
  }

  if (state.inningsStatus === INNINGS_STATUS.COMPLETED) {
    throw new Error('Cannot record delivery: innings is already completed.');
  }

  const seq = Number(delivery.seq);
  if (!Number.isInteger(seq) || seq <= 0) {
    throw new Error('Delivery sequence number (seq) must be a positive integer.');
  }

  if (state.processedSeqs.includes(seq)) {
    throw new Error(`Duplicate delivery sequence number: ${seq}.`);
  }

  if (!state.striker || !state.nonStriker) {
    throw new Error('Both striker and non-striker must be set.');
  }

  const bowlerName = delivery.bowler || state.currentBowler;
  if (!bowlerName || typeof bowlerName !== 'string') {
    throw new Error('A valid bowler must be specified.');
  }

  const batterRuns = assertNonNegativeInt(delivery.batterRuns, 'batterRuns');
  const extras = delivery.extras || {};
  const wideRuns = assertNonNegativeInt(extras.wide, 'extras.wide');
  const noBallRuns = assertNonNegativeInt(extras.noBall, 'extras.noBall');
  const byeRuns = assertNonNegativeInt(extras.bye, 'extras.bye');
  const legByeRuns = assertNonNegativeInt(extras.legBye, 'extras.legBye');
  const penaltyRuns = assertNonNegativeInt(extras.penalty, 'extras.penalty');

  if (wideRuns > 0 && noBallRuns > 0) {
    throw new Error('A single delivery cannot be both a wide and a no-ball.');
  }

  if (wideRuns > 0 && batterRuns > 0) {
    throw new Error('Batter runs cannot be scored off a wide delivery.');
  }

  if (delivery.wicket) {
    if (!VALID_WICKET_TYPES.has(delivery.wicket.type)) {
      throw new Error(`Invalid wicket type: ${delivery.wicket.type}.`);
    }
    const outBatter = delivery.wicket.batterOut || state.striker;
    if (outBatter !== state.striker && outBatter !== state.nonStriker) {
      throw new Error(`Dismissed batter "${outBatter}" is not currently at the crease.`);
    }
    // Under cricket rules, only run out (or hit the ball twice/obstructing) can occur off a wide/no-ball.
    if (
      (wideRuns > 0 || noBallRuns > 0) &&
      delivery.wicket.type !== WICKET_TYPES.RUN_OUT &&
      !(wideRuns > 0 && delivery.wicket.type === WICKET_TYPES.STUMPED)
    ) {
      throw new Error(
        `Wicket type "${delivery.wicket.type}" is not valid on an illegal delivery.`
      );
    }
  }

  return {
    seq,
    bowlerName,
    batterRuns,
    wideRuns,
    noBallRuns,
    byeRuns,
    legByeRuns,
    penaltyRuns,
  };
}
