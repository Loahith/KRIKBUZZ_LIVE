/**
 * Krikbuzz Live — Real Interactive Walkthrough Steps
 * Every step points to an actual implemented UI element and route.
 */

export const TOUR_STORAGE_KEY = 'krikbuzz-tour-status';
export const TOUR_START_EVENT = 'krikbuzz:start-tour';

export function triggerProductTour() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TOUR_START_EVENT));
  }
}

export const TOUR_STEPS = [
  {
    id: 'live-banner',
    route: '/',
    selector: '[data-tour="live-banner"]',
    title: 'Persistent Live Score Banner',
    description:
      'Stay locked onto the live score, overs, run rate, latest ball, and 1st-innings total as you move between every page.',
    category: 'Live',
  },
  {
    id: 'theme-toggle',
    route: '/',
    selector: '[data-tour="theme-toggle"]',
    title: 'Day / Night Match Theme',
    description:
      'Roll the cricket ball toggle anytime to switch between Day Match (Light) and Night Match (Dark) mode.',
    category: 'Appearance',
  },
  {
    id: 'sfx-toggle',
    route: '/',
    selector: '[data-tour="sfx-toggle"]',
    title: 'Optional Cricket Sound Effects',
    description:
      'Turn on realistic bat cracks and ball-hitting-stumps audio effects for live wickets, fours, and sixes. Muted by default.',
    category: 'Audio',
  },
  {
    id: 'home-dashboard',
    route: '/',
    selector: '#main-content',
    title: 'Home Match Hub',
    description:
      'Your central dashboard with the featured live match, upcoming fixtures, and recently completed match results.',
    category: 'Dashboard',
  },
  {
    id: 'live-match-board',
    route: '/live-match',
    selector: '[aria-label="Live scoreboard"]',
    title: 'Live Match Centre & Chase Bar',
    description:
      'Follow real-time WebSocket updates with striker/bowler stats, the Powerplay (1–6) badge, and the 2nd-innings runs-needed chase bar.',
    category: 'Live Match',
  },
  {
    id: 'audio-booth',
    route: '/live-match',
    selector: '[data-tour="audio-booth"]',
    title: 'Bilingual Audio Commentary Booth',
    description:
      'Listen to RJ Balaji (Male) and Samantha (Female) react live in English or Tamil (தமிழ்) with a smart queue so both finish before the next ball.',
    category: 'Commentary',
  },
  {
    id: 'ball-timeline',
    route: '/live-match',
    selector: '[role="tablist"]',
    title: 'Over-Grouped Ball-by-Ball Feed',
    description:
      'Every delivery is grouped cleanly by over with mini ball chips, run totals, wickets, and instant match info.',
    category: 'Live Match',
  },
  {
    id: 'scorecard-page',
    route: '/scorecard',
    selector: '#main-content',
    title: 'Detailed Scorecards',
    description:
      'Inspect complete batting and bowling tables including runs, balls faced, fours, sixes, strike rate, maidens, economy, and fall of wickets.',
    category: 'Scorecard',
  },
  {
    id: 'predictions-page',
    route: '/predictions',
    selector: '#main-content',
    title: 'Over-Run Predictions (Free)',
    description:
      'Pick 0–5, 6–10, or 11+ runs before each over starts. Predictions lock on the first ball and score 10 pts (exact) or 3 pts (adjacent).',
    category: 'Predictions',
  },
  {
    id: 'leaderboard-page',
    route: '/leaderboard',
    selector: '#main-content',
    title: 'Live Leaderboard',
    description:
      'Watch real-time rankings update after every completed over based on verified prediction accuracy. Strictly free virtual points.',
    category: 'Leaderboard',
  },
  {
    id: 'fan-chat-page',
    route: '/fan-chat',
    selector: '#main-content',
    title: 'Moderated Fan Chat',
    description:
      'Discuss every delivery in real time with fellow fans, protected by a 5 messages / 10s rate limit and automatic abuse moderation.',
    category: 'Community',
  },
  {
    id: 'ai-assistant-page',
    route: '/ai-assistant',
    selector: '#main-content',
    title: 'AI Ask the Match',
    description:
      'Ask about the score, top scorer, current bowler, or last over and get answers grounded strictly in verified match data.',
    category: 'AI Assistant',
  },
  {
    id: 'profile-page',
    route: '/profile',
    selector: '#main-content',
    title: 'Your Fan Profile',
    description:
      'Track your total points, leaderboard rank, exact accuracy, recent prediction activity, and privacy status in one view.',
    category: 'Profile',
  },
  {
    id: 'settings-page',
    route: '/settings',
    selector: '#main-content',
    title: 'Settings & Replay Tour',
    description:
      'Customize browser alerts, data saver, account privacy, timezone/time format, and restart this guided tour anytime from here.',
    category: 'Settings',
  },
];
