/**
 * Krikbuzz Live — Clear, Specific Interactive Product Walkthrough
 * Every step targets a REAL compact UI element (never the giant #main-content shell)
 * so the spotlight always draws a crisp glowing border around the exact feature.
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
      'Pinned at the top of every page. Shows live runs, wickets, overs, run rate, latest ball, and the 1st-innings score during chases.',
    tip: 'Click the score anytime to jump straight into Live Match Centre.',
    category: 'Live',
  },
  {
    id: 'theme-toggle',
    route: '/',
    selector: '[data-tour="theme-toggle"]',
    title: 'Day / Night Match Toggle',
    description:
      'Roll the cricket ball switch to flip the entire app between Day Match (Light) and Night Match (Dark) themes.',
    tip: 'Your selected theme stays saved across refreshes and logins.',
    category: 'Theme',
  },
  {
    id: 'sfx-toggle',
    route: '/',
    selector: '[data-tour="sfx-toggle"]',
    title: 'Cricket Sound Effects',
    description:
      'Optional bat-crack and ball-hitting-stumps sounds for live SIX, FOUR, and WICKET pop-ups. Starts muted by default.',
    tip: 'Click the speaker icon once to unlock sound effects.',
    category: 'Audio',
  },
  {
    id: 'navigation',
    route: '/',
    selector: '[data-tour="desktop-nav"]',
    title: 'Quick Match Navigation',
    description:
      'Switch smoothly between Home, Live Match, Scorecard, Predictions, Leaderboard, Fan Chat, AI Assistant, Profile, and Settings.',
    tip: 'On mobile, use the bottom navigation bar and drawer menu.',
    category: 'Navigation',
  },
  {
    id: 'featured-match',
    route: '/',
    selector: 'section[aria-labelledby="featured-match-title"]',
    title: 'Featured Live Match',
    description:
      'Your Home Match Hub highlights the live match right at the top, followed by upcoming fixtures and recent results.',
    tip: 'Tap View Match to follow ball-by-ball updates live.',
    category: 'Home',
  },
  {
    id: 'live-match-board',
    route: '/live-match',
    selector: '[aria-label="Live scoreboard"]',
    title: 'Live Scoreboard & Chase Bar',
    description:
      'Shows live striker/non-striker stats, current bowler figures, the Powerplay (1–6) badge, and runs needed from balls left in Innings 2.',
    tip: 'Every ball updates automatically over WebSocket in real time.',
    category: 'Live Match',
  },
  {
    id: 'audio-booth',
    route: '/live-match',
    selector: '[data-tour="audio-booth"]',
    title: 'Bilingual Audio Commentary',
    description:
      'Hear RJ Balaji (Male) and Samantha (Female) react and debate live in English or Tamil (தமிழ்) using a smart non-overlapping queue.',
    tip: 'Switch EN | தமிழ் anytime and click Start Live Audio.',
    category: 'Commentary',
  },
  {
    id: 'ball-tabs',
    route: '/live-match',
    selector: '[role="tablist"]',
    title: 'Over-Grouped Ball-by-Ball',
    description:
      'Deliveries are neatly split by over with mini ball chips, total runs, wickets, and a Match Info tab for venue and toss details.',
    tip: 'When a match finishes, the table cleanly resets for the next match.',
    category: 'Live Match',
  },
  {
    id: 'scorecard-header',
    route: '/scorecard',
    selector: '#main-content header',
    title: 'Complete Scorecards',
    description:
      'Full batting and bowling scorecards with runs, balls faced, 4s, 6s, strike rate, maidens, economy rate, extras, and fall of wickets.',
    tip: 'All stats follow real cricket scoring rules (legal balls only).',
    category: 'Scorecard',
  },
  {
    id: 'predictions-header',
    route: '/predictions',
    selector: '#main-content header',
    title: 'Free Over-Run Predictions',
    description:
      'Predict the next over total (0–5, 6–10, or 11+ runs). Locked on the very first ball and scored automatically: 10 pts exact, 3 pts adjacent.',
    tip: 'Strictly free virtual entertainment points — no betting or cash.',
    category: 'Predictions',
  },
  {
    id: 'leaderboard-header',
    route: '/leaderboard',
    selector: '#main-content header',
    title: 'Live Leaderboard',
    description:
      'Rankings update live after every completed over based on verified scored predictions. Users who hide themselves in Privacy stay hidden.',
    tip: 'Check your exact rank and points right at the top.',
    category: 'Leaderboard',
  },
  {
    id: 'fan-chat-header',
    route: '/fan-chat',
    selector: '#main-content header',
    title: 'Moderated Fan Chat',
    description:
      'Chat live with fellow fans for the current match. Protected by a 5 messages / 10s rate limit and automatic abuse/spam moderation.',
    tip: 'Blocked messages return HTTP 422 and are never broadcast.',
    category: 'Community',
  },
  {
    id: 'ai-assistant-header',
    route: '/ai-assistant',
    selector: '#main-content header',
    title: 'AI Ask the Match',
    description:
      'Ask about the score, top scorer, current bowler, or last over and get factual answers grounded strictly in stored MongoDB match data.',
    tip: 'Try clicking any suggested question chip to test it instantly.',
    category: 'AI Assistant',
  },
  {
    id: 'profile-header',
    route: '/profile',
    selector: '#main-content header',
    title: 'Your Fan Profile',
    description:
      'See your real prediction points, leaderboard rank, accuracy %, recent prediction history, and active privacy preferences.',
    tip: 'Click Edit Settings directly from your profile card.',
    category: 'Profile',
  },
  {
    id: 'settings-replay',
    route: '/settings',
    selector: '[data-tour="tour-replay"]',
    title: 'Replay This Tour Anytime',
    description:
      'You can restart this walkthrough whenever you want right here in Settings — or click the (?) Help icon in the top header.',
    tip: 'All settings save straight to your MongoDB account.',
    category: 'Complete',
  },
];
