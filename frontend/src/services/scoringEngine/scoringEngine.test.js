import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyDelivery,
  calculateEconomyRate,
  calculateRunRate,
  calculateStrikeRate,
  createInitialMatchState,
  formatCricketOvers,
  INNINGS_STATUS,
  replayDeliveries,
  WICKET_TYPES,
} from './index.js';

function createBaseMatch(overrides = {}) {
  return createInitialMatchState({
    id: 'test-match-1',
    format: 'T20',
    series: 'Unit Test Series',
    venue: 'Test Ground',
    battingTeam: { name: 'India', shortName: 'IND', color: '#2457A6' },
    bowlingTeam: { name: 'Australia', shortName: 'AUS', color: '#D62828' },
    battingOrder: [
      'Rohit Sharma',
      'Shubman Gill',
      'Virat Kohli',
      'Suryakumar Yadav',
      'Hardik Pandya',
    ],
    openingBowler: 'Mitchell Starc',
    maxOvers: 2,
    ...overrides,
  });
}

describe('Cricket math helpers', () => {
  it('formats overs using integer legal-ball arithmetic only', () => {
    assert.equal(formatCricketOvers(0), '0.0');
    assert.equal(formatCricketOvers(1), '0.1');
    assert.equal(formatCricketOvers(5), '0.5');
    assert.equal(formatCricketOvers(6), '1.0');
    assert.equal(formatCricketOvers(84), '14.0');
    assert.equal(formatCricketOvers(86), '14.2');
    assert.equal(formatCricketOvers(89), '14.5');
    assert.equal(formatCricketOvers(90), '15.0');
  });

  it('calculates run rate, strike rate, and economy accurately', () => {
    assert.equal(calculateRunRate(125, 86), 8.72);
    assert.equal(calculateRunRate(0, 0), 0);
    assert.equal(calculateStrikeRate(45, 30), 150);
    assert.equal(calculateStrikeRate(0, 0), 0);
    assert.equal(calculateEconomyRate(24, 18), 8);
    assert.equal(calculateEconomyRate(10, 0), 0);
  });
});

describe('Normal deliveries & strike rotation', () => {
  it('records dot ball, single, double, triple, four, and six correctly', () => {
    let state = createBaseMatch();

    // Ball 1: DOT (Rohit on strike)
    state = applyDelivery(state, { seq: 1, batterRuns: 0 });
    assert.equal(state.score.runs, 0);
    assert.equal(state.score.legalBalls, 1);
    assert.equal(state.score.overs, '0.1');
    assert.equal(state.striker, 'Rohit Sharma');

    // Ball 2: SINGLE (Rohit scores 1 -> rotates to Gill)
    state = applyDelivery(state, { seq: 2, batterRuns: 1 });
    assert.equal(state.score.runs, 1);
    assert.equal(state.striker, 'Shubman Gill');
    assert.equal(state.batters['Rohit Sharma'].runs, 1);
    assert.equal(state.batters['Rohit Sharma'].balls, 2);

    // Ball 3: DOUBLE (Gill stays on strike)
    state = applyDelivery(state, { seq: 3, batterRuns: 2 });
    assert.equal(state.score.runs, 3);
    assert.equal(state.striker, 'Shubman Gill');

    // Ball 4: TRIPLE (Gill scores 3 -> rotates to Rohit)
    state = applyDelivery(state, { seq: 4, batterRuns: 3 });
    assert.equal(state.score.runs, 6);
    assert.equal(state.striker, 'Rohit Sharma');

    // Ball 5: FOUR (Rohit hits 4 -> stays on strike)
    state = applyDelivery(state, { seq: 5, batterRuns: 4 });
    assert.equal(state.score.runs, 10);
    assert.equal(state.batters['Rohit Sharma'].fours, 1);
    assert.equal(state.striker, 'Rohit Sharma');

    // Ball 6: SIX (over completes -> rotates strike to Gill)
    state = applyDelivery(state, { seq: 6, batterRuns: 6 });
    assert.equal(state.score.runs, 16);
    assert.equal(state.score.overs, '1.0');
    assert.equal(state.batters['Rohit Sharma'].runs, 11);
    assert.equal(state.batters['Rohit Sharma'].balls, 4);
    assert.equal(state.batters['Rohit Sharma'].sixes, 1);
    assert.equal(state.batters['Rohit Sharma'].strikeRate, 275);
    assert.equal(state.bowlers['Mitchell Starc'].overs, '1.0');
    assert.equal(state.bowlers['Mitchell Starc'].runsConceded, 16);
    assert.equal(state.bowlers['Mitchell Starc'].economy, 16);
    assert.equal(state.striker, 'Shubman Gill');
  });
});

describe('Extras & illegal deliveries', () => {
  it('handles wide, wide with additional runs, no-ball, no-ball with bat runs, bye, and leg bye', () => {
    let state = createBaseMatch();

    // Wide (1 run, not legal ball, not ball faced)
    state = applyDelivery(state, { seq: 1, extras: { wide: 1 } });
    assert.equal(state.score.runs, 1);
    assert.equal(state.score.legalBalls, 0);
    assert.equal(state.extras.wide, 1);
    assert.equal(state.batters['Rohit Sharma'].balls, 0);
    assert.equal(state.bowlers['Mitchell Starc'].wides, 1);
    assert.equal(state.bowlers['Mitchell Starc'].runsConceded, 1);

    // Wide + 1 extra run crossed (2 wides, rotates strike)
    state = applyDelivery(state, { seq: 2, extras: { wide: 2 } });
    assert.equal(state.score.runs, 3);
    assert.equal(state.score.legalBalls, 0);
    assert.equal(state.striker, 'Shubman Gill');
    assert.equal(state.bowlers['Mitchell Starc'].wides, 3);

    // No-ball with 4 bat runs (5 total runs, NOT legal ball, ball IS faced by batter)
    state = applyDelivery(state, { seq: 3, batterRuns: 4, extras: { noBall: 1 } });
    assert.equal(state.score.runs, 8);
    assert.equal(state.score.legalBalls, 0);
    assert.equal(state.extras.noBall, 1);
    assert.equal(state.batters['Shubman Gill'].runs, 4);
    assert.equal(state.batters['Shubman Gill'].fours, 1);
    assert.equal(state.batters['Shubman Gill'].balls, 1);
    assert.equal(state.bowlers['Mitchell Starc'].noBalls, 1);
    assert.equal(state.bowlers['Mitchell Starc'].runsConceded, 8);

    // Bye (1 run, legal ball, NOT charged to bowler)
    state = applyDelivery(state, { seq: 4, extras: { bye: 1 } });
    assert.equal(state.score.runs, 9);
    assert.equal(state.score.legalBalls, 1);
    assert.equal(state.extras.bye, 1);
    assert.equal(state.bowlers['Mitchell Starc'].runsConceded, 8);
    assert.equal(state.striker, 'Rohit Sharma');

    // Leg bye (2 runs, legal ball, NOT charged to bowler)
    state = applyDelivery(state, { seq: 5, extras: { legBye: 2 } });
    assert.equal(state.score.runs, 11);
    assert.equal(state.score.legalBalls, 2);
    assert.equal(state.extras.legBye, 2);
    assert.equal(state.bowlers['Mitchell Starc'].runsConceded, 8);
    assert.equal(state.striker, 'Rohit Sharma');
  });

  it('handles multiple extras in one delivery (no-ball + 2 leg byes)', () => {
    let state = createBaseMatch();
    state = applyDelivery(state, {
      seq: 1,
      extras: { noBall: 1, legBye: 2 },
    });
    assert.equal(state.score.runs, 3);
    assert.equal(state.score.legalBalls, 0);
    assert.equal(state.extras.noBall, 1);
    assert.equal(state.extras.legBye, 2);
    assert.equal(state.extras.total, 3);
    assert.equal(state.bowlers['Mitchell Starc'].runsConceded, 1);
  });
});

describe('Wickets & edge cases', () => {
  it('credits bowler on bowled wicket and replaces dismissed batter', () => {
    let state = createBaseMatch();
    state = applyDelivery(state, {
      seq: 1,
      wicket: { type: WICKET_TYPES.BOWLED, batterOut: 'Rohit Sharma' },
    });
    assert.equal(state.score.wickets, 1);
    assert.equal(state.score.legalBalls, 1);
    assert.equal(state.bowlers['Mitchell Starc'].wickets, 1);
    assert.equal(state.batters['Rohit Sharma'].isOut, true);
    assert.equal(state.batters['Rohit Sharma'].dismissal, 'b Mitchell Starc');
    assert.equal(state.striker, 'Virat Kohli');
  });

  it('does NOT credit bowler on run out during an illegal wide delivery', () => {
    let state = createBaseMatch();
    state = applyDelivery(state, {
      seq: 1,
      extras: { wide: 1 },
      wicket: {
        type: WICKET_TYPES.RUN_OUT,
        batterOut: 'Shubman Gill',
        fielder: 'Glenn Maxwell',
      },
    });
    assert.equal(state.score.runs, 1);
    assert.equal(state.score.legalBalls, 0);
    assert.equal(state.score.wickets, 1);
    assert.equal(state.bowlers['Mitchell Starc'].wickets, 0);
    assert.equal(state.nonStriker, 'Virat Kohli');
    assert.equal(state.batters['Shubman Gill'].dismissal, 'run out (Glenn Maxwell)');
  });

  it('does NOT complete over on wide or no-ball on the final ball of an over', () => {
    let state = createBaseMatch();
    for (let i = 1; i <= 5; i += 1) {
      state = applyDelivery(state, { seq: i, batterRuns: 0 });
    }
    assert.equal(state.score.overs, '0.5');

    // Wide on 0.5 -> still 0.5
    state = applyDelivery(state, { seq: 6, extras: { wide: 1 } });
    assert.equal(state.score.overs, '0.5');
    assert.equal(state.score.legalBalls, 5);

    // No-ball on 0.5 -> still 0.5
    state = applyDelivery(state, { seq: 7, extras: { noBall: 1 } });
    assert.equal(state.score.overs, '0.5');
    assert.equal(state.score.legalBalls, 5);

    // Legal dot ball -> completes over 1.0
    state = applyDelivery(state, { seq: 8, batterRuns: 0 });
    assert.equal(state.score.overs, '1.0');
    assert.equal(state.score.legalBalls, 6);
    assert.equal(state.bowlers['Mitchell Starc'].maidens, 0);
  });

  it('records a maiden over when bowler concedes 0 runs across 6 legal balls', () => {
    const state = replayDeliveries(
      {
        id: 'maiden-test',
        battingTeam: { name: 'India', shortName: 'IND', color: '#2457A6' },
        bowlingTeam: { name: 'Australia', shortName: 'AUS', color: '#D62828' },
        battingOrder: ['A', 'B', 'C'],
        openingBowler: 'Pat Cummins',
        maxOvers: 2,
      },
      [
        { seq: 1, batterRuns: 0 },
        { seq: 2, batterRuns: 0 },
        { seq: 3, extras: { bye: 1 } }, // bye does NOT spoil maiden
        { seq: 4, batterRuns: 0 },
        { seq: 5, batterRuns: 0 },
        { seq: 6, batterRuns: 0 },
      ]
    );
    assert.equal(state.score.overs, '1.0');
    assert.equal(state.bowlers['Pat Cummins'].maidens, 1);
    assert.equal(state.bowlers['Pat Cummins'].runsConceded, 0);
    assert.equal(state.bowlers['Pat Cummins'].economy, 0);
  });

  it('rejects duplicate delivery sequence numbers', () => {
    let state = createBaseMatch();
    state = applyDelivery(state, { seq: 1, batterRuns: 4 });
    assert.throws(() => applyDelivery(state, { seq: 1, batterRuns: 1 }), /Duplicate delivery sequence number/);
  });

  it('marks innings completed when max overs are bowled', () => {
    let state = createBaseMatch({ maxOvers: 1 });
    for (let i = 1; i <= 6; i += 1) {
      state = applyDelivery(state, { seq: i, batterRuns: 1 });
    }
    assert.equal(state.inningsStatus, INNINGS_STATUS.COMPLETED);
    assert.throws(() => applyDelivery(state, { seq: 7, batterRuns: 1 }), /innings is already completed/);
  });

  it('marks innings completed when target is chased in 2nd innings', () => {
    let state = createBaseMatch({ innings: 2, target: 7, maxOvers: 2 });
    state = applyDelivery(state, { seq: 1, batterRuns: 4 });
    state = applyDelivery(state, { seq: 2, batterRuns: 4 });
    assert.equal(state.inningsStatus, INNINGS_STATUS.COMPLETED);
    assert.match(state.inningsResult, /won by 4 wickets/);
  });
});
