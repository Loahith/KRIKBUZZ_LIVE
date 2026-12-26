import styles from './TeamBadge.module.css';

/**
 * Clean geometric emblem placeholder for teams.
 * Ready to accept an optional `logoUrl` prop when backend assets are connected.
 */
export function TeamBadge({ name, shortName, color = '#333333', logoUrl, size = 'md' }) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${name} logo`}
        className={`${styles.badge} ${styles.image} ${styles[size]}`}
      />
    );
  }

  return (
    <span
      className={`${styles.badge} ${styles[size]}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {shortName}
    </span>
  );
}
