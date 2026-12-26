export const DEMO_MATCH_ID = 'demo';

export const TEAM_INDIA = {
  name: 'India',
  shortName: 'IND',
  color: '#2457A6',
};

export const TEAM_AUSTRALIA = {
  name: 'Australia',
  shortName: 'AUS',
  color: '#D62828',
};

export const SQUAD_INDIA = {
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
  bowlers: [
    'Jasprit Bumrah',
    'Arshdeep Singh',
    'Hardik Pandya',
    'Kuldeep Yadav',
    'Ravindra Jadeja',
    'Axar Patel',
  ],
};

export const SQUAD_AUSTRALIA = {
  battingOrder: [
    'Travis Head',
    'Mitchell Marsh',
    'Steve Smith',
    'Glenn Maxwell',
    'Marcus Stoinis',
    'Tim David',
    'Alex Carey',
    'Pat Cummins',
    'Mitchell Starc',
    'Adam Zampa',
    'Josh Hazlewood',
  ],
  bowlers: [
    'Mitchell Starc',
    'Josh Hazlewood',
    'Pat Cummins',
    'Adam Zampa',
    'Glenn Maxwell',
    'Marcus Stoinis',
  ],
};

export const DEMO_MATCH_DEFAULTS = {
  matchId: DEMO_MATCH_ID,
  format: 'T20 International',
  series: 'Krikbuzz Live Demo Series',
  venue: 'Wankhede Stadium, Mumbai (Demo)',
  toss: 'India won the toss and elected to bat first',
  maxOvers: 20,
  powerplayOvers: 6,
  intervalMs: Number(process.env.SIMULATOR_INTERVAL_MS) || 5000,
  overGapMs: Number(process.env.SIMULATOR_OVER_GAP_MS) || 5000,
};

export function getSquadForTeam(teamShortName) {
  return teamShortName === 'IND' ? SQUAD_INDIA : SQUAD_AUSTRALIA;
}
