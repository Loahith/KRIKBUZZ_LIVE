import styles from './ConnectionStatus.module.css';

const STATUS_LABELS = {
  CONNECTED: 'CONNECTED',
  CONNECTING: 'CONNECTING',
  RECONNECTING: 'RECONNECTING',
  DISCONNECTED: 'DISCONNECTED',
};

export function ConnectionStatus({ status = 'DISCONNECTED' }) {
  const normalized = STATUS_LABELS[status] || 'DISCONNECTED';

  return (
    <span
      className={`${styles.pill} ${styles[normalized.toLowerCase()]}`}
      role="status"
      aria-live="polite"
      title={`Live connection status: ${normalized}`}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span>{normalized}</span>
    </span>
  );
}
