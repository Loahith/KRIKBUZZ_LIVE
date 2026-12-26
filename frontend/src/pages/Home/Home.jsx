import {
  ArrowRight,
  ClipboardList,
  LogIn,
  MessageSquare,
  Radio,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { MatchSection } from '../../components/home/MatchSection';
import { FeaturedMatchCard } from '../../components/match-card/FeaturedMatchCard';
import { MatchCard } from '../../components/match-card/MatchCard';
import { UpcomingMatchCard } from '../../components/match-card/UpcomingMatchCard';
import {
  SAMPLE_RECENT_MATCHES,
  SAMPLE_UPCOMING_MATCHES,
} from '../../data/sampleMatches';
import { useAuth } from '../../hooks/useAuth';
import { useMatch } from '../../hooks/useMatch';
import styles from './Home.module.css';

const INTRO_FEATURES = [
  {
    id: 'live-match',
    icon: Radio,
    title: 'Live Match Center',
    description: 'Track live scores, overs, run rates, and ball-by-ball action from one pinned broadcast view.',
  },
  {
    id: 'scorecard',
    icon: ClipboardList,
    title: 'Detailed Scorecard',
    description: 'Review innings totals, batting figures, bowling spells, and key wickets in a clean layout.',
  },
  {
    id: 'predictions',
    icon: Target,
    title: 'Match Predictions',
    description: 'Test your cricket instincts with over-by-over and match outcome predictions.',
  },
  {
    id: 'leaderboard',
    icon: Trophy,
    title: 'Fan Leaderboard',
    description: 'Climb the rankings and compare your prediction streaks with fellow fans.',
  },
  {
    id: 'fan-chat',
    icon: MessageSquare,
    title: 'Fan Chat',
    description: 'Celebrate boundaries, discuss tactics, and react to every over with the community.',
  },
  {
    id: 'ai-assistant',
    icon: Sparkles,
    title: 'AI Match Assistant',
    description: 'Get instant match context, momentum summaries, and answers with Ask the Match.',
  },
];

export function Home() {
  const { isAuthenticated, user } = useAuth();
  const { bannerMatch } = useMatch();

  if (!isAuthenticated) {
    return (
      <div className={styles.page}>
        {/* Intro Hero Banner (Day & Dark stadium banners preserved) */}
        <section className={styles.welcome} aria-labelledby="home-intro-title">
          <div className={styles.welcomeContent}>
            <div className={styles.welcomeBadges}>
              <Badge variant="primary">Krikbuzz Live</Badge>
              <Badge variant="sample">Every Ball. Live.</Badge>
            </div>
            <h1 id="home-intro-title" className={styles.heading}>
              Your Modern Cricket Match Hub
            </h1>
            <p className={styles.lead}>
              Follow live match action, detailed scorecards, fan predictions,
              leaderboards, real-time chat, and AI match insights in one fast,
              mobile-first cricket experience.
            </p>
            <div className={styles.heroActions}>
              <Button to="/signup" variant="primary" size="md">
                Get Started
                <ArrowRight size={16} aria-hidden="true" />
              </Button>
              <Button to="/login" variant="secondary" size="md">
                <LogIn size={16} aria-hidden="true" />
                Log In
              </Button>
            </div>
          </div>
        </section>

        {/* Product Features */}
        <MatchSection
          id="intro-features-title"
          title="Everything You Need on Match Day"
          hint="Built for cricket fans"
        >
          <div className={styles.featureGrid}>
            {INTRO_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.id} className={styles.featureCard}>
                  <span className={styles.featureIcon} aria-hidden="true">
                    <Icon size={20} strokeWidth={2} />
                  </span>
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureDesc}>{feature.description}</p>
                </article>
              );
            })}
          </div>
        </MatchSection>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Authenticated Welcome Hero */}
      <section className={styles.welcome} aria-labelledby="home-welcome-title">
        <div className={styles.welcomeContent}>
          <div className={styles.welcomeBadges}>
            <Badge variant="primary">Welcome back</Badge>
            <Badge variant="sample">Match Day Hub</Badge>
          </div>
          <h1 id="home-welcome-title" className={styles.heading}>
            Hello, {user?.name?.split(' ')[0] || 'Fan'}
          </h1>
          <p className={styles.lead}>
            Follow match action from one clean, mobile-first hub with a
            persistent live score banner, upcoming fixtures, recent results, and
            instant navigation across every feature.
          </p>
        </div>
      </section>

      {/* Featured Live Match */}
      <MatchSection
        id="featured-match-title"
        title="Featured Live Match"
        hint="Sample live card"
      >
        <FeaturedMatchCard match={bannerMatch} />
      </MatchSection>

      {/* Upcoming Matches */}
      <MatchSection
        id="upcoming-matches-title"
        title="Upcoming Matches"
        hint="Sample schedule"
      >
        <div className={styles.upcomingRow}>
          {SAMPLE_UPCOMING_MATCHES.map((match) => (
            <div key={match.id} className={styles.upcomingSlide}>
              <UpcomingMatchCard match={match} />
            </div>
          ))}
        </div>
      </MatchSection>

      {/* Recent Matches */}
      <MatchSection
        id="recent-matches-title"
        title="Recent Matches"
        hint="Sample results"
      >
        <div className={styles.recentGrid}>
          {SAMPLE_RECENT_MATCHES.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      </MatchSection>
    </div>
  );
}
