import styles from './CricketLoader.module.css';

/**
 * Reusable Cricket Loading System.
 * Variants: 'ball' | 'wickets' | 'bat' | 'floodlights' | 'progress'
 */
export function CricketLoader({
  variant = 'ball',
  label = 'Loading match data…',
  compact = false,
}) {
  return (
    <div
      className={`${styles.wrap} ${compact ? styles.compact : ''}`}
      role="status"
      aria-live="polite"
    >
      {variant === 'ball' && (
        <span className={styles.spinningBall} aria-hidden="true">
          <svg viewBox="0 0 36 36" width="34" height="34">
            <circle cx="18" cy="18" r="15" fill="#D62828" stroke="#7F1010" strokeWidth="2" />
            <path
              d="M11 6.5C15.5 13 15.5 23 11 29.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeDasharray="2.5 2"
            />
            <path
              d="M25 6.5C20.5 13 20.5 23 25 29.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeDasharray="2.5 2"
            />
          </svg>
        </span>
      )}

      {variant === 'wickets' && (
        <span className={styles.wickets} aria-hidden="true">
          <i className={styles.stump} />
          <i className={`${styles.stump} ${styles.stumpMid}`} />
          <i className={styles.stump} />
          <b className={styles.bail} />
        </span>
      )}

      {variant === 'bat' && (
        <span className={styles.batSwing} aria-hidden="true">
          <i className={styles.batBlade} />
        </span>
      )}

      {variant === 'floodlights' && (
        <span className={styles.floodlights} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      )}

      {variant === 'progress' && (
        <span className={styles.pitchTrack} aria-hidden="true">
          <i className={styles.rollingBall} />
        </span>
      )}

      {label && <span className={styles.label}>{label}</span>}
    </div>
  );
}
