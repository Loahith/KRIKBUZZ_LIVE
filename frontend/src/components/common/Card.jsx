import styles from './Card.module.css';

export function Card({ children, className = '', padding = 'md', ...rest }) {
  return (
    <div
      className={`${styles.card} ${styles[`pad-${padding}`]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
