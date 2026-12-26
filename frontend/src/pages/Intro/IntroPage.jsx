import {
  ArrowRight,
  Play,
  ShieldCheck,
  Smartphone,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { TeamBadge } from '../../components/common/TeamBadge';
import { SAMPLE_LIVE_MATCH } from '../../data/sampleLiveMatch';
import { formatOvers, formatScore } from '../../utils/formatters';
import styles from './IntroPage.module.css';

const HERO_FEATURES = [
  {
    id: 'live-matches',
    icon: Play,
    title: 'Live Matches',
    subtitle: 'Follow every ball in real-time',
  },
  {
    id: 'predictions',
    icon: Trophy,
    title: 'Predictions',
    subtitle: 'Test your cricket knowledge',
  },
  {
    id: 'community',
    icon: Users,
    title: 'Fan Community',
    subtitle: 'Connect with cricket lovers',
  },
];

const TOP_FANS = [
  { id: 'f1', label: 'VK', bg: '#2457A6' },
  { id: 'f2', label: 'RS', bg: '#D62828' },
  { id: 'f3', label: 'JB', bg: '#1F7A4D' },
  { id: 'f4', label: 'HP', bg: '#D98C16' },
];

export function IntroPage() {
  const { battingTeam, bowlingTeam, score, status } = SAMPLE_LIVE_MATCH;

  return (
    <div className={styles.page}>
      {/* Full-bleed stadium backdrop */}
      <div className={styles.backdrop} aria-hidden="true" />
      <div className={styles.vignette} aria-hidden="true" />

      {/* Top Glass Header */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            <img
              src="/icons/favicon.svg"
              alt=""
              width="32"
              height="32"
              className={styles.brandMark}
              aria-hidden="true"
            />
            <span className={styles.brandText}>
              <span className={styles.brandPrimary}>Krikbuzz</span>
              <span className={styles.brandBadge}>LIVE</span>
            </span>
          </Link>

          <div className={styles.headerRight}>
            <Link to="/login" className={styles.loginBtn}>
              Login
            </Link>
            <Link to="/signup" className={styles.signupBtn}>
              Signup
            </Link>
          </div>
        </div>
      </header>

      {/* Main Hero Stage */}
      <main className={styles.hero}>
        <div className={styles.heroInner}>
          {/* Left Copy Column */}
          <div className={styles.copyCol}>
            <span className={styles.liveChip}>
              <span className={styles.liveDot} aria-hidden="true" />
              Live Cricket 24/7
            </span>

            <h1 className={styles.title}>
              <span className={styles.titleWhite}>Krikbuzz </span>
              <span className={styles.titleRed}>Live</span>
            </h1>

            <p className={styles.tagline}>Watch. Predict. Connect.</p>

            <p className={styles.subtitle}>
              Your ultimate cricket companion for live scores, smart predictions
              and a vibrant fan community.
            </p>

            <div className={styles.featurePills}>
              {HERO_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.id} className={styles.featurePill}>
                    <span className={styles.featureIcon} aria-hidden="true">
                      <Icon size={17} strokeWidth={2.2} fill={feat.id === 'live-matches' ? 'currentColor' : 'none'} />
                    </span>
                    <div className={styles.featureText}>
                      <p className={styles.featureTitle}>{feat.title}</p>
                      <p className={styles.featureSub}>{feat.subtitle}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={styles.ctaRow}>
              <Link to="/signup" className={styles.primaryCta}>
                <span>Get Started</span>
                <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right Floating Broadcast Cards */}
          <div className={styles.widgetsCol} aria-label="Sample live preview cards">
            {/* Live Score Floating Card */}
            <article className={`${styles.glassCard} ${styles.scoreCard}`}>
              <div className={styles.cardTop}>
                <span className={styles.cardLabel}>
                  <span className={styles.smallDot} aria-hidden="true" />
                  Live Score
                </span>
                <span className={styles.cardLiveBadge}>{status}</span>
              </div>

              <div className={styles.scoreMatchup}>
                <TeamBadge
                  name={battingTeam.name}
                  shortName={battingTeam.shortName}
                  color={battingTeam.color}
                  size="md"
                />
                <div className={styles.scoreCenter}>
                  <p className={styles.teamsLine}>
                    {battingTeam.shortName} vs {bowlingTeam.shortName}
                  </p>
                  <p className={`${styles.bigScore} tabular-nums`}>
                    {formatScore(score.runs, score.wickets)}
                  </p>
                  <p className={`${styles.oversLine} tabular-nums`}>
                    {formatOvers(score.overs)}
                  </p>
                </div>
                <TeamBadge
                  name={bowlingTeam.name}
                  shortName={bowlingTeam.shortName}
                  color={bowlingTeam.color}
                  size="md"
                />
              </div>
              <p className={styles.sampleCaption}>Sample Preview</p>
            </article>

            {/* Match Prediction Floating Card */}
            <article className={`${styles.glassCard} ${styles.predictionCard}`}>
              <div className={styles.cardTop}>
                <span className={styles.cardLabel}>
                  <Trophy size={15} className={styles.goldIcon} aria-hidden="true" />
                  Match Prediction
                </span>
              </div>

              <div className={styles.barGroup}>
                <div className={styles.barHeader}>
                  <span className={styles.teamPick}>
                    <TeamBadge name={battingTeam.name} shortName={battingTeam.shortName} color="#2457A6" size="sm" />
                    {battingTeam.name}
                  </span>
                  <span className={styles.pct}>78%</span>
                </div>
                <div className={styles.barTrack}>
                  <div className={`${styles.barFill} ${styles.barInd}`} style={{ width: '78%' }} />
                </div>
              </div>

              <div className={styles.barGroup}>
                <div className={styles.barHeader}>
                  <span className={styles.teamPick}>
                    <TeamBadge name={bowlingTeam.name} shortName={bowlingTeam.shortName} color="#D62828" size="sm" />
                    {bowlingTeam.name}
                  </span>
                  <span className={styles.pct}>22%</span>
                </div>
                <div className={styles.barTrack}>
                  <div className={`${styles.barFill} ${styles.barAus}`} style={{ width: '22%' }} />
                </div>
              </div>
            </article>

            {/* Top Fans Floating Card */}
            <article className={`${styles.glassCard} ${styles.fansCard}`}>
              <span className={styles.cardLabel}>
                <Users size={15} aria-hidden="true" />
                Top Fans
              </span>
              <div className={styles.avatarRow}>
                {TOP_FANS.map((fan) => (
                  <span
                    key={fan.id}
                    className={styles.avatar}
                    style={{ backgroundColor: fan.bg }}
                    aria-hidden="true"
                  >
                    {fan.label}
                  </span>
                ))}
                <span className={styles.avatarCount}>+10K</span>
              </div>
            </article>
          </div>
        </div>
      </main>

      {/* Bottom Broadcast Highlight Bar */}
      <footer id="highlights" className={styles.bottomBar}>
        <div className={styles.bottomInner}>
          <div className={styles.highlightList}>
            <div className={styles.highlightItem}>
              <Zap size={24} className={styles.iconAmber} aria-hidden="true" />
              <div>
                <p className={styles.highlightTitle}>Real-Time Updates</p>
                <p className={styles.highlightSub}>Never miss a moment</p>
              </div>
            </div>

            <div className={styles.highlightDivider} aria-hidden="true" />

            <div className={styles.highlightItem}>
              <ShieldCheck size={24} className={styles.iconGreen} aria-hidden="true" />
              <div>
                <p className={styles.highlightTitle}>Trusted &amp; Secure</p>
                <p className={styles.highlightSub}>Your data, our priority</p>
              </div>
            </div>

            <div className={styles.highlightDivider} aria-hidden="true" />

            <div className={styles.highlightItem}>
              <Smartphone size={24} className={styles.iconLime} aria-hidden="true" />
              <div>
                <p className={styles.highlightTitle}>Cross-Platform</p>
                <p className={styles.highlightSub}>Play anywhere, anytime</p>
              </div>
            </div>
          </div>

          <div className={styles.sloganBanner}>
            <p className={styles.sloganTop}>ONE GAME. MILLIONS OF FANS.</p>
            <p className={styles.sloganBottom}>KRIKBUZZ LIVE.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
