/**
 * Integer-based cricket math helpers.
 * Overs are NEVER calculated with floating-point/decimal arithmetic.
 */

export function formatCricketOvers(legalBalls) {
  const safeBalls = Math.max(0, Math.floor(Number(legalBalls) || 0));
  const completedOvers = Math.floor(safeBalls / 6);
  const ballsInCurrentOver = safeBalls % 6;
  return `${completedOvers}.${ballsInCurrentOver}`;
}

export function calculateRunRate(totalRuns, legalBalls) {
  const safeBalls = Math.floor(Number(legalBalls) || 0);
  if (safeBalls <= 0) {
    return 0;
  }
  return Number((totalRuns / (safeBalls / 6)).toFixed(2));
}

export function calculateStrikeRate(runs, ballsFaced) {
  const safeBalls = Math.floor(Number(ballsFaced) || 0);
  if (safeBalls <= 0) {
    return 0;
  }
  return Number(((runs / safeBalls) * 100).toFixed(2));
}

export function calculateEconomyRate(runsConceded, legalBalls) {
  const safeBalls = Math.floor(Number(legalBalls) || 0);
  if (safeBalls <= 0) {
    return 0;
  }
  return Number((runsConceded / (safeBalls / 6)).toFixed(2));
}

export function formatRate(value) {
  const num = Number(value);
  return Number.isNaN(num) ? '0.00' : num.toFixed(2);
}
