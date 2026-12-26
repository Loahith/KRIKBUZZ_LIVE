import { Ball } from '../models/Ball.js';
import { generateCompletion } from './aiService.js';
import { wsBroadcaster } from './wsBroadcaster.js';

// In-process deduplication guard preventing duplicate commentary for the same matchId:seq.
const generatedKeys = new Set();

export function buildDeterministicCommentary(ball) {
  const { batter, bowler, label, totalRuns, wicket, dismissal, extrasBreakdown } = ball;

  if (wicket) {
    return `Huge breakthrough! ${bowler} strikes — ${batter} is out (${dismissal || 'dismissed'}).`;
  }
  if (label === 'SIX') {
    return `Launched cleanly! ${batter} clears the ropes off ${bowler} for SIX!`;
  }
  if (label === 'FOUR') {
    return `Crisply timed! ${batter} finds the gap off ${bowler} for FOUR.`;
  }
  if (extrasBreakdown?.noBall > 0 && ball.batterRuns > 0) {
    return `No-ball punished! ${batter} takes ${ball.batterRuns} off the bat (${totalRuns} total runs).`;
  }
  if (extrasBreakdown?.noBall > 0) {
    return `Overstepped! No-ball called against ${bowler} (${totalRuns} extra).`;
  }
  if (extrasBreakdown?.wide > 0) {
    return `Strays wide from ${bowler} — ${totalRuns} extra${totalRuns === 1 ? '' : 's'} added.`;
  }
  if (extrasBreakdown?.bye > 0) {
    return `Sneaks through for ${extrasBreakdown.bye} bye${extrasBreakdown.bye === 1 ? '' : 's'}.`;
  }
  if (extrasBreakdown?.legBye > 0) {
    return `Off the pads — ${extrasBreakdown.legBye} leg bye${extrasBreakdown.legBye === 1 ? '' : 's'} taken.`;
  }
  if (label === 'DOT') {
    return `Good discipline from ${bowler} — dot ball to ${batter}, building pressure.`;
  }
  if (totalRuns === 1) {
    return `A clever single by ${batter} off ${bowler} keeps the scoreboard moving.`;
  }
  if (totalRuns === 2) {
    return `Well placed by ${batter} — quick running brings two runs.`;
  }
  if (totalRuns === 3) {
    return `Excellent placement in the outfield! Three runs completed by ${batter}.`;
  }
  return `${bowler} to ${batter}: ${totalRuns} run${totalRuns === 1 ? '' : 's'} added.`;
}

/**
 * Generates, persists, and broadcasts grounded ball commentary asynchronously.
 * Never throws and never blocks the simulator or live WebSocket ball broadcast.
 */
export async function generateAndBroadcastCommentary({ matchId, ballDoc }) {
  const seq = ballDoc.sequenceNumber;
  const dedupeKey = `${matchId}:${seq}`;
  if (generatedKeys.has(dedupeKey)) {
    return null;
  }
  generatedKeys.add(dedupeKey);
  if (generatedKeys.size > 1000) {
    const first = generatedKeys.values().next().value;
    generatedKeys.delete(first);
  }

  let commentary = null;

  try {
    const factSummary = {
      batter: ballDoc.batter,
      bowler: ballDoc.bowler,
      outcome: ballDoc.label,
      batterRuns: ballDoc.batterRuns,
      extras: ballDoc.extras,
      extraType: ballDoc.extraType,
      totalRuns: ballDoc.totalRuns,
      wicket: ballDoc.wicket,
      dismissal: ballDoc.dismissal,
    };

    commentary = await generateCompletion({
      systemPrompt:
        'You are a concise cricket commentator. Write exactly ONE exciting sentence under 20 words describing ONLY the provided ball facts. Never invent boundaries, wickets, or player names.',
      userPrompt: JSON.stringify(factSummary),
      maxTokens: 60,
      temperature: 0.35,
      timeoutMs: 4000,
    });
  } catch {
    commentary = null;
  }

  const finalCommentary = commentary || buildDeterministicCommentary(ballDoc);

  try {
    await Ball.updateOne(
      { matchId, sequenceNumber: seq },
      { $set: { commentary: finalCommentary } }
    );

    wsBroadcaster.broadcastEvent(matchId, {
      type: 'commentary_generated',
      seq,
      commentary: finalCommentary,
    });
  } catch {
    // Non-fatal: match state and ball record are already persisted.
  }

  return finalCommentary;
}
