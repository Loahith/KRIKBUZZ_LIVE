import { generateCompletion } from './aiService.js';
import { wsBroadcaster } from './wsBroadcaster.js';

/**
 * Pure grounded innings summary generator producing exactly 3 highlights
 * strictly from verified persisted match statistics.
 */
export function buildDeterministicInningsSummary(matchDoc) {
  const teamName = matchDoc?.battingTeam?.name || 'Batting Team';
  const bowlingName = matchDoc?.bowlingTeam?.name || 'Bowling Team';
  const innings = matchDoc?.innings || 1;
  const runs = matchDoc?.totalRuns ?? 0;
  const wickets = matchDoc?.wickets ?? 0;
  const overs = matchDoc?.currentOver || '0.0';
  const runRate = Number(matchDoc?.runRate ?? 0).toFixed(2);
  const extrasTotal = matchDoc?.extras?.total ?? 0;

  const batters = (matchDoc?.batters || []).filter((b) => (b.balls || 0) > 0 || (b.runs || 0) > 0);
  const bowlers = (matchDoc?.bowlers || []).filter((bw) => (bw.legalBalls || 0) > 0);

  const topBatter = [...batters].sort((a, b) => (b.runs || 0) - (a.runs || 0))[0];
  const bestBowler = [...bowlers].sort(
    (a, b) =>
      (b.wickets || 0) - (a.wickets || 0) ||
      (a.runsConceded || 0) - (b.runsConceded || 0)
  )[0];

  const totalFours = batters.reduce((sum, b) => sum + (b.fours || 0), 0);
  const totalSixes = batters.reduce((sum, b) => sum + (b.sixes || 0), 0);

  const highlight1 = topBatter
    ? `Top scorer: ${topBatter.name} scored ${topBatter.runs} off ${topBatter.balls} balls (${topBatter.fours || 0} fours, ${topBatter.sixes || 0} sixes).`
    : `${teamName} posted ${runs}/${wickets} in ${overs} overs (RR ${runRate}).`;

  const highlight2 = bestBowler
    ? `Best bowling: ${bestBowler.name} returned ${bestBowler.wickets}/${bestBowler.runsConceded} in ${bestBowler.overs} overs (Econ ${Number(bestBowler.economy || 0).toFixed(2)}).`
    : `${bowlingName} restricted ${teamName} to a run rate of ${runRate}.`;

  const highlight3 = `Boundary count: ${totalFours} fours and ${totalSixes} sixes, with ${extrasTotal} extra run${extrasTotal === 1 ? '' : 's'} conceded.`;

  return {
    innings,
    teamName,
    runs,
    wickets,
    overs,
    title: `Innings ${innings} Summary — ${teamName} ${runs}/${wickets}`,
    summary: `${teamName} finished Innings ${innings} at ${runs}/${wickets} after ${overs} overs (run rate ${runRate}).`,
    highlights: [highlight1, highlight2, highlight3],
    source: 'verified-db',
  };
}

/**
 * Generates and broadcasts an AI innings summary with exactly 3 highlights
 * asynchronously after an innings ends. Never blocks the simulator.
 */
export async function generateAndBroadcastInningsSummary({ matchId, matchDoc }) {
  const base = buildDeterministicInningsSummary(matchDoc);

  let finalSummary = base.summary;
  let finalHighlights = base.highlights;
  let source = 'verified-db';

  try {
    const raw = await generateCompletion({
      systemPrompt:
        'You are a concise cricket analyst. Return STRICT JSON only: {"summary":"one sentence","highlights":["point 1","point 2","point 3"]}. Use ONLY the provided verified facts. Never invent numbers or player names.',
      userPrompt: JSON.stringify({
        innings: base.innings,
        team: base.teamName,
        score: `${base.runs}/${base.wickets}`,
        overs: base.overs,
        facts: base.highlights,
      }),
      maxTokens: 180,
      temperature: 0.25,
      timeoutMs: 5000,
    });

    if (raw) {
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      if (
        typeof parsed?.summary === 'string' &&
        Array.isArray(parsed?.highlights) &&
        parsed.highlights.length === 3
      ) {
        finalSummary = parsed.summary.trim();
        finalHighlights = parsed.highlights.map((h) => String(h).trim());
        source = 'llm-grounded';
      }
    }
  } catch {
    // Graceful fallback to deterministic grounded highlights.
  }

  const payload = {
    ...base,
    summary: finalSummary,
    highlights: finalHighlights,
    source,
    generatedAt: new Date().toISOString(),
  };

  try {
    wsBroadcaster.broadcastEvent(matchId, {
      type: 'innings_summary',
      innings: payload.innings,
      data: payload,
    });
  } catch {
    // Non-fatal broadcast error.
  }

  return payload;
}
