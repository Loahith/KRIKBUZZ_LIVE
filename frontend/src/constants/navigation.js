import {
  ClipboardList,
  Home,
  MessageSquare,
  Radio,
  Settings,
  Sparkles,
  Target,
  Trophy,
  User,
} from 'lucide-react';

/**
 * Single source of truth for application navigation.
 * Reused across desktop sidebar, mobile bottom bar, mobile drawer, and Home quick links.
 */
export const NAV_ITEMS = [
  {
    id: 'home',
    label: 'Home',
    shortLabel: 'Home',
    path: '/',
    icon: Home,
    description: 'Match hub, highlights, and quick access',
    showInMobileBar: true,
  },
  {
    id: 'live-match',
    label: 'Live Match',
    shortLabel: 'Live',
    path: '/live-match',
    icon: Radio,
    description: 'Live score center and ball-by-ball updates',
    showInMobileBar: true,
  },
  {
    id: 'scorecard',
    label: 'Scorecard',
    shortLabel: 'Scores',
    path: '/scorecard',
    icon: ClipboardList,
    description: 'Batting, bowling, and fall of wickets',
    showInMobileBar: true,
  },
  {
    id: 'predictions',
    label: 'Predictions',
    shortLabel: 'Predict',
    path: '/predictions',
    icon: Target,
    description: 'Over-by-over fan match predictions',
    showInMobileBar: false,
  },
  {
    id: 'leaderboard',
    label: 'Leaderboard',
    shortLabel: 'Ranks',
    path: '/leaderboard',
    icon: Trophy,
    description: 'Top predictors and fan rankings',
    showInMobileBar: false,
  },
  {
    id: 'fan-chat',
    label: 'Fan Chat',
    shortLabel: 'Chat',
    path: '/fan-chat',
    icon: MessageSquare,
    description: 'Live match discussion with fans',
    showInMobileBar: true,
  },
  {
    id: 'ai-assistant',
    label: 'AI Assistant',
    shortLabel: 'AI',
    path: '/ai-assistant',
    icon: Sparkles,
    description: 'Match insights and Ask the Match',
    showInMobileBar: false,
  },
  {
    id: 'profile',
    label: 'Profile',
    shortLabel: 'Profile',
    path: '/profile',
    icon: User,
    description: 'Your stats, badges, and preferences',
    showInMobileBar: false,
  },
  {
    id: 'settings',
    label: 'Settings',
    shortLabel: 'Settings',
    path: '/settings',
    icon: Settings,
    description: 'Appearance, theme, and app preferences',
    showInMobileBar: false,
  },
];

export const MOBILE_BAR_ITEMS = NAV_ITEMS.filter((item) => item.showInMobileBar);
