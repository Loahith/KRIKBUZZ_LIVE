/**
 * Formatting helpers for scoreboard display values.
 */

export function formatScore(runs, wickets) {
  return `${runs}/${wickets}`;
}

export function formatRunRate(runRate) {
  const numericValue = Number(runRate);
  if (Number.isNaN(numericValue)) {
    return '0.00';
  }
  return numericValue.toFixed(2);
}

export function formatOvers(overs) {
  return `${overs} Overs`;
}
