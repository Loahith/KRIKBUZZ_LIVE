/**
 * Controlled sample match configuration and ordered delivery sequence.
 * Processed through the pure scoring engine so every stat is mathematically accurate.
 */
export const LIVE_MATCH_CONFIG = {
  id: 'ind-vs-aus-001',
  format: 'T20 International',
  series: 'Sample T20 Series',
  venue: 'Wankhede Stadium, Mumbai (Sample)',
  date: '23 Dec 2026',
  toss: 'India won the toss and elected to bat first',
  innings: 1,
  maxOvers: 20,
  target: null,
  battingTeam: {
    name: 'India',
    shortName: 'IND',
    color: '#2457A6',
  },
  bowlingTeam: {
    name: 'Australia',
    shortName: 'AUS',
    color: '#D62828',
  },
  battingOrder: [
    'Rohit Sharma',
    'Shubman Gill',
    'Virat Kohli',
    'Suryakumar Yadav',
    'Rishabh Pant',
    'Hardik Pandya',
    'Ravindra Jadeja',
    'Axar Patel',
    'Jasprit Bumrah',
    'Arshdeep Singh',
    'Kuldeep Yadav',
  ],
  openingBowler: 'Mitchell Starc',
  availableBowlers: [
    'Mitchell Starc',
    'Pat Cummins',
    'Josh Hazlewood',
    'Adam Zampa',
    'Glenn Maxwell',
  ],
};

// Realistic 3.2 overs (20 legal balls + 2 illegal extras) covering dots, 1, 2, 3, FOUR, SIX,
// wide, no-ball with bat runs, bye, leg bye, caught, and run out.
export const SEED_DELIVERIES = [
  // Over 1 — Mitchell Starc
  { seq: 1, bowler: 'Mitchell Starc', batterRuns: 0, commentary: 'Full outside off, left alone watchfully.' },
  { seq: 2, bowler: 'Mitchell Starc', batterRuns: 4, commentary: 'Timed through extra cover — races away for FOUR!' },
  { seq: 3, bowler: 'Mitchell Starc', batterRuns: 1, commentary: 'Tapped into mid-on gap for a quick single.' },
  { seq: 4, bowler: 'Mitchell Starc', extras: { wide: 1 }, commentary: 'Drifts down leg side, wide called.' },
  { seq: 5, bowler: 'Mitchell Starc', batterRuns: 0, commentary: 'Crisp back-foot punch straight to point.' },
  { seq: 6, bowler: 'Mitchell Starc', batterRuns: 2, commentary: 'Flicked square of the wicket for a brace.' },
  { seq: 7, bowler: 'Mitchell Starc', batterRuns: 1, commentary: 'Pushed to deep backward square leg.' },

  // Over 2 — Josh Hazlewood
  { seq: 8, bowler: 'Josh Hazlewood', batterRuns: 0, commentary: 'Hard length outside off, beaten!' },
  { seq: 9, bowler: 'Josh Hazlewood', batterRuns: 6, commentary: 'Picked up off the pads — massive SIX over square leg!' },
  { seq: 10, bowler: 'Josh Hazlewood', extras: { legBye: 1 }, commentary: 'Clipped off the pad, scampers across for a leg bye.' },
  {
    seq: 11,
    bowler: 'Josh Hazlewood',
    wicket: { type: 'caught', batterOut: 'Rohit Sharma', fielder: 'Alex Carey' },
    commentary: 'Edged behind! Sharp take by Carey behind the stumps.',
  },
  { seq: 12, bowler: 'Josh Hazlewood', batterRuns: 0, commentary: 'Solid forward defense from the new batter.' },
  { seq: 13, bowler: 'Josh Hazlewood', batterRuns: 4, commentary: 'Classic cover drive — pure timing for FOUR!' },

  // Over 3 — Pat Cummins
  { seq: 14, bowler: 'Pat Cummins', batterRuns: 3, commentary: 'Threaded past mid-off, they sprint back for THREE!' },
  { seq: 15, bowler: 'Pat Cummins', batterRuns: 4, extras: { noBall: 1 }, commentary: 'Overstepped! Slapped past point for FOUR — no-ball!' },
  { seq: 16, bowler: 'Pat Cummins', batterRuns: 0, commentary: 'Free hit dug out back to the bowler.' },
  { seq: 17, bowler: 'Pat Cummins', extras: { bye: 1 }, commentary: 'Beats bat and keeper? Slightly fumbled, one bye taken.' },
  { seq: 18, bowler: 'Pat Cummins', batterRuns: 2, commentary: 'Worked through mid-wicket for two.' },
  { seq: 19, bowler: 'Pat Cummins', batterRuns: 1, commentary: 'Steered down to third man.' },
  {
    seq: 20,
    bowler: 'Pat Cummins',
    wicket: { type: 'run_out', batterOut: 'Shubman Gill', fielder: 'Glenn Maxwell' },
    commentary: 'Direct hit from backward point! Short of the crease — RUN OUT!',
  },

  // Over 4 (in progress) — Adam Zampa
  { seq: 21, bowler: 'Adam Zampa', batterRuns: 1, commentary: 'Drives gently down to long-off.' },
  { seq: 22, bowler: 'Adam Zampa', batterRuns: 4, commentary: 'Inside-out over extra cover — FOUR!' },
];
