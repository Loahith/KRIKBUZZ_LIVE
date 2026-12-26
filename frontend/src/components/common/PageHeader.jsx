import { Badge } from './Badge';
import styles from './PageHeader.module.css';

export function PageHeader({ title, subtitle, badgeText, action }) {
  return (
    <header className={styles.header}>
      <div className={styles.titleBlock}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{title}</h1>
          {badgeText && <Badge variant="sample">{badgeText}</Badge>}
        </div>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      {action && <div className={styles.action}>{action}</div>}
    </header>
  );
}
