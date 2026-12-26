import { Play, Trophy, Users } from 'lucide-react';
import styles from './AuthShell.module.css';

const AUTH_FEATURES = [
  {
    id: 'live',
    icon: Play,
    title: 'LIVE MATCH',
    desc: 'Follow every delivery.',
  },
  {
    id: 'predict',
    icon: Trophy,
    title: 'PREDICTIONS',
    desc: 'Test your cricket knowledge.',
  },
  {
    id: 'community',
    icon: Users,
    title: 'FAN COMMUNITY',
    desc: 'Connect with cricket lovers.',
  },
];

/**
 * Shared full-bleed split-screen layout for Login, Signup, and Forgot Password.
 * Preserves the pinned Header and LiveScoreBanner above it.
 */
export function AuthShell({ children }) {
  return (
    <section className={styles.stage}>
      <div className={styles.backdrop} aria-hidden="true" />
      <div className={styles.overlay} aria-hidden="true" />

      <div className={styles.inner}>
        {/* Left Stadium Showcase Column */}
        <div className={styles.showcase}>
          <div className={styles.headlineBlock}>
            <h2 className={styles.headline}>
              <span className={styles.lineWhite}>EVERY BALL.</span>
              <span className={styles.lineWhite}>EVERY MOMENT.</span>
              <span className={styles.lineRed}>EVERY FAN.</span>
            </h2>
            <p className={styles.tagline}>
              Experience the excitement of cricket in one place.
            </p>
          </div>

          <div className={styles.features}>
            {AUTH_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.id} className={styles.featureItem}>
                  <span className={styles.featureIcon} aria-hidden="true">
                    <Icon
                      size={16}
                      strokeWidth={2.2}
                      fill={feat.id === 'live' ? 'currentColor' : 'none'}
                    />
                  </span>
                  <div>
                    <p className={styles.featureTitle}>{feat.title}</p>
                    <p className={styles.featureDesc}>{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Auth Card Column */}
        <div className={styles.formCol}>{children}</div>
      </div>

      {/* Bottom Left Crimson Broadcast Ribbon */}
      <div className={styles.ribbonWrap} aria-hidden="true">
        <div className={styles.ribbon}>
          <span>ONE GAME. MILLIONS OF FANS.</span>
          <strong>KRIKBUZZ LIVE.</strong>
        </div>
        <span className={styles.ribbonSlash} />
        <span className={styles.ribbonSlash} />
      </div>
    </section>
  );
}
