import test from 'node:test';
import assert from 'node:assert/strict';

import { buildFunnyBanter } from './audioBanter.js';
import {
  EVENT_EMOTION_PROFILES,
  splitIntoNaturalPhrases,
} from './speechDeliveryEngine.js';

const baseMatch = {
  battingTeam: { name: 'India', shortName: 'IND' },
  bowlingTeam: { name: 'Australia', shortName: 'AUS' },
  innings: 1,
  maxOvers: 20,
  score: { runs: 64, wickets: 2, legalBalls: 42 },
};

const ALL_EVENTS = Object.keys(EVENT_EMOTION_PROFILES);

test('splitIntoNaturalPhrases breaks expressive commentary into multiple spoken beats', () => {
  const parts = splitIntoNaturalPhrases(
    "Gone! The stumps are dancing! The batter's innings has checked out."
  );
  assert.equal(parts.length, 3);
  assert.equal(parts[0], 'Gone!');
  assert.equal(parts[1], 'The stumps are dancing!');
});

test('Rohan is always faster than Meera across every event and both languages', () => {
  for (const lang of ['en', 'ta']) {
    for (const eventType of ALL_EVENTS) {
      const [rohan, meera] = buildFunnyBanter(
        { seq: 10, label: 'DOT', totalRuns: 0 },
        baseMatch,
        lang,
        eventType
      );
      assert.ok(
        rohan.rate > meera.rate,
        `Expected Rohan (${rohan.rate}) > Meera (${meera.rate}) for ${eventType} (${lang})`
      );
    }
  }
});

test('pitch and rate values stay inside natural human-safe bounds', () => {
  for (const lang of ['en', 'ta']) {
    for (const eventType of ALL_EVENTS) {
      const plans = buildFunnyBanter(
        { seq: 3, label: 'SIX', totalRuns: 6 },
        baseMatch,
        lang,
        eventType
      );
      for (const plan of plans) {
        assert.ok(plan.pitch >= 0.80 && plan.pitch <= 1.34);
        assert.ok(plan.rate >= 0.92 && plan.rate <= 1.38);
        for (const chunk of plan.chunks) {
          assert.ok(chunk.pitch >= 0.80 && chunk.pitch <= 1.34);
          assert.ok(chunk.rate >= 0.92 && chunk.rate <= 1.38);
          assert.ok(chunk.pauseAfterMs >= 80);
        }
      }
    }
  }
});

test('all 9 required commentary scenarios produce expressive emotion metadata and phrases', () => {
  const scenarios = [
    { event: 'DOT', expectedEmotion: 'playful' },
    { event: 'FOUR', expectedEmotion: 'excited' },
    { event: 'SIX', expectedEmotion: 'explosive' },
    { event: 'WICKET', expectedEmotion: 'dramatic' },
    { event: 'SINGLE', expectedEmotion: 'casual' },
    { event: 'CALM', expectedEmotion: 'relaxed' },
    { event: 'REVIEW', expectedEmotion: 'suspenseful' },
  ];

  for (const s of scenarios) {
    const en = buildFunnyBanter({ seq: 2, label: s.event, totalRuns: 0 }, baseMatch, 'en', s.event);
    const ta = buildFunnyBanter({ seq: 2, label: s.event, totalRuns: 0 }, baseMatch, 'ta', s.event);

    assert.equal(en[0].emotion, s.expectedEmotion);
    assert.equal(ta[0].emotion, s.expectedEmotion);
    assert.ok(en[0].chunks.length >= 1);
    assert.ok(ta[0].chunks.length >= 1);
    assert.equal(en[1].speaker, 'meera');
    assert.equal(ta[1].speaker, 'meera');
  }
});

test('detects CLOSE_FINISH automatically in tense second-innings chases', () => {
  const tenseMatch = {
    ...baseMatch,
    innings: 2,
    target: 180,
    score: { runs: 168, wickets: 6, legalBalls: 112 },
  };
  const [rohan] = buildFunnyBanter(
    { seq: 5, label: '1', totalRuns: 1 },
    tenseMatch,
    'en'
  );
  assert.equal(rohan.emotion, 'tense');
  assert.equal(rohan.eventType, 'TWO_OVERS_LEFT');
  assert.match(rohan.line, /12/);
  assert.match(rohan.line, /two overs|8 balls/i);
});

test('generates winner and loser lines when match completes', () => {
  const finishedMatch = {
    ...baseMatch,
    innings: 2,
    inningsStatus: 'completed',
    target: 160,
    score: { runs: 162, wickets: 5, legalBalls: 114 },
  };
  const [rohan, meera] = buildFunnyBanter(
    { seq: 114, label: 'FOUR', totalRuns: 4 },
    finishedMatch,
    'en'
  );
  assert.equal(rohan.eventType, 'MATCH_WIN');
  assert.match(rohan.line, /India/);
  assert.match(meera.line, /Australia/);
});

test('generates last-over and powerplay-end contextual lines', () => {
  const lastOverMatch = {
    ...baseMatch,
    innings: 2,
    target: 180,
    score: { runs: 171, wickets: 7, legalBalls: 116 },
  };
  const [rohanLast] = buildFunnyBanter({ seq: 116, label: '1', totalRuns: 1 }, lastOverMatch, 'en');
  assert.equal(rohanLast.eventType, 'LAST_OVER');
  assert.match(rohanLast.line, /9 runs/);
  assert.match(rohanLast.line, /4 balls/);

  const ppMatch = {
    ...baseMatch,
    innings: 1,
    score: { runs: 54, wickets: 1, legalBalls: 36 },
  };
  const [rohanPP] = buildFunnyBanter({ seq: 36, label: '1', totalRuns: 1 }, ppMatch, 'en');
  assert.equal(rohanPP.eventType, 'POWERPLAY_END');
  assert.match(rohanPP.line, /54\/1/);
});
