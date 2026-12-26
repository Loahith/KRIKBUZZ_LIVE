import { Ball } from '../models/Ball.js';
import { Match } from '../models/Match.js';

/**
 * Retrieves verified, strictly MongoDB-backed match facts for Ask the Match.
 * Never fabricates missing player stats or future outcomes.
 */
export async function getVerifiedMatchContext(matchId) {
  const match = await Match.findOne({ matchId }).lean();
  if (!match) {
    return null;
  }

  const cycleNumber = match.cycleNumber || 1;
  const recentBalls = await Ball.find({
    matchId,
    cycleNumber,
    innings: match.innings,
  })
    .sort({ sequenceNumber: -1 })
    .limit(18)
    .lean();

  const batters = match.batters || [];
  const batted = batters.filter((b) => b.hasBatted);
  const topScorer = [...batted].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0] || null;
  const totalFours = batted.reduce((sum, b) => sum + (b.fours || 0), 0);
  const totalSixes = batted.reduce((sum, b) => sum + (b.sixes || 0), 0);

  const completedOvers = Math.floor((match.legalBalls || 0) / 6);
  let previousOver = null;
  if (completedOvers >= 1) {
    const prevOverIndex = completedOvers - 1;
    const prevBalls = await Ball.find({
      matchId,
      cycleNumber,
      innings: match.innings,
      overNumber: prevOverIndex,
    })
      .sort({ sequenceNumber: 1 })
      .lean();

    if (prevBalls.length > 0) {
      previousOver = {
        overNumber: prevOverIndex + 1,
        runs: prevBalls.reduce((sum, b) => sum + (b.totalRuns || 0), 0),
        wickets: prevBalls.filter((b) => b.wicket).length,
        deliveries: prevBalls.map((b) => b.label),
      };
    }
  }

  const lastWicket = (match.fallOfWickets || []).at(-1) || null;
  const runsNeeded =
    match.target !== null && match.target !== undefined
      ? Math.max(0, match.target - match.totalRuns)
      : null;

  const ballsRemaining =
    match.maxOvers ? Math.max(0, match.maxOvers * 6 - (match.legalBalls || 0)) : null;

  return {
    matchId: match.matchId,
    format: match.format,
    series: match.series,
    venue: match.venue,
    status: match.status,
    innings: match.innings,
    inningsStatus: match.inningsStatus,
    battingTeam: match.battingTeam?.name || '',
    bowlingTeam: match.bowlingTeam?.name || '',
    totalRuns: match.totalRuns,
    wickets: match.wickets,
    overs: match.currentOver,
    runRate: match.runRate,
    target: match.target,
    runsNeeded,
    ballsRemaining,
    striker: batters.find((b) => b.name === match.striker) || null,
    nonStriker: batters.find((b) => b.name === match.nonStriker) || null,
    currentBowler: (match.bowlers || []).find((bw) => bw.name === match.currentBowler) || null,
    topScorer,
    boundaries: { fours: totalFours, sixes: totalSixes, total: totalFours + totalSixes },
    extras: match.extras || { total: 0, wide: 0, noBall: 0, bye: 0, legBye: 0 },
    lastWicket,
    previousOver,
    latestBall: recentBalls[0] || null,
    lastSequenceNumber: match.lastSequenceNumber || 0,
  };
}
