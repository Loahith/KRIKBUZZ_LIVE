import styles from './Badge.module.css';

/**
 * Compact status/category pill.
 * Variants: 'neutral' | 'primary' | 'blue' | 'live' | 'sample'
 */
export function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span className={`${styles.badge} ${styles[variant]} ${className}`.trim()}>
      {children}
    </span>
  );
}
