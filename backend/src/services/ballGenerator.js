import { WICKET_TYPES } from '../../../frontend/src/services/scoringEngine/index.js';

/**
 * Configurable weighted probabilities for realistic T20 cricket deliveries.
 * Sum = 100.
 */
export const DEFAULT_OUTCOME_PROBABILITIES = [
  { key: 'dot', weight: 30 },
  { key: 'single', weight: 28 },
  { key: 'double', weight: 9 },
  { key: 'triple', weight: 2 },
  { key: 'four', weight: 12 },
  { key: 'six', weight: 6 },
  { key: 'wide', weight: 3 },
  { key: 'no_ball', weight: 2 },
  { key: 'bye', weight: 1 },
  { key: 'leg_bye', weight: 2 },
  { key: 'wicket', weight: 5 },
];

const WICKET_WEIGHTS = [
  { type: WICKET_TYPES.CAUGHT, weight: 46 },
  { type: WICKET_TYPES.BOWLED, weight: 22 },
  { type: WICKET_TYPES.LBW, weight: 14 },
  { type: WICKET_TYPES.RUN_OUT, weight: 10 },
  { type: WICKET_TYPES.STUMPED, weight: 6 },
  { type: WICKET_TYPES.HIT_WICKET, weight: 2 },
];

function pickWeighted(items, randomFn = Math.random) {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let threshold = randomFn() * total;
  for (const item of items) {
    threshold -= item.weight;
    if (threshold <= 0) {
      return item;
    }
  }
  return items[items.length - 1];
}

export function pickNextBowler(availableBowlers, currentBowler, randomFn = Math.random) {
  if (!Array.isArray(availableBowlers) || availableBowlers.length === 0) {
    return currentBowler;
  }
  const eligible = availableBowlers.filter((b) => b !== currentBowler);
  const pool = eligible.length > 0 ? eligible : availableBowlers;
  const idx = Math.floor(randomFn() * pool.length);
  return pool[idx];
}

export function generateRealisticDelivery({
  seq,
  state,
  availableBowlers,
  fielders,
  randomFn = Math.random,
}) {
  // Change bowler automatically at the start of every new over.
  const isStartOfNewOver =
    state.score.legalBalls > 0 && state.score.legalBalls % 6 === 0 && state.balls.at(-1)?.isLegalBall;
  const bowler = isStartOfNewOver
    ? pickNextBowler(availableBowlers, state.currentBowler, randomFn)
    : state.currentBowler;

  const outcome = pickWeighted(DEFAULT_OUTCOME_PROBABILITIES, randomFn).key;
  const fielder =
    Array.isArray(fielders) && fielders.length > 0
      ? fielders[Math.floor(randomFn() * fielders.length)]
      : 'Fielder';

  switch (outcome) {
    case 'dot':
      return { seq, bowler, batterRuns: 0 };
    case 'single':
      return { seq, bowler, batterRuns: 1 };
    case 'double':
      return { seq, bowler, batterRuns: 2 };
    case 'triple':
      return { seq, bowler, batterRuns: 3 };
    case 'four':
      return { seq, bowler, batterRuns: 4 };
    case 'six':
      return { seq, bowler, batterRuns: 6 };
    case 'wide': {
      const extraWide = randomFn() < 0.15 ? 2 : 1;
      return { seq, bowler, extras: { wide: extraWide } };
    }
    case 'no_ball': {
      const batOffNoBall = randomFn() < 0.45 ? (randomFn() < 0.4 ? 4 : 1) : 0;
      return { seq, bowler, batterRuns: batOffNoBall, extras: { noBall: 1 } };
    }
    case 'bye':
      return { seq, bowler, extras: { bye: 1 } };
    case 'leg_bye':
      return { seq, bowler, extras: { legBye: randomFn() < 0.25 ? 2 : 1 } };
    case 'wicket': {
      const chosen = pickWeighted(WICKET_WEIGHTS, randomFn).type;
      const batterOut =
        chosen === WICKET_TYPES.RUN_OUT && randomFn() < 0.35
          ? state.nonStriker
          : state.striker;
      return {
        seq,
        bowler,
        wicket: {
          type: chosen,
          batterOut,
          fielder:
            chosen === WICKET_TYPES.CAUGHT ||
            chosen === WICKET_TYPES.RUN_OUT ||
            chosen === WICKET_TYPES.STUMPED
              ? fielder
              : null,
        },
      };
    }
    default:
      return { seq, bowler, batterRuns: 0 };
  }
}
