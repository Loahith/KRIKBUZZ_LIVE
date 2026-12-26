import styles from './MatchSection.module.css';

/**
 * Reusable section wrapper for Home page content blocks.
 */
export function MatchSection({ id, title, hint, children }) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.header}>
        <h2 id={id} className={styles.title}>
          {title}
        </h2>
        {hint && <span className={styles.hint}>{hint}</span>}
      </div>
      {children}
    </section>
  );
}
