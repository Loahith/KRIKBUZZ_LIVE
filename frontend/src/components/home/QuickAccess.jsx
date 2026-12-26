import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NAV_ITEMS } from '../../constants/navigation';
import styles from './QuickAccess.module.css';

const QUICK_ACCESS_IDS = [
  'scorecard',
  'predictions',
  'leaderboard',
  'fan-chat',
  'ai-assistant',
];

/**
 * Clean 5-card quick access strip reading directly from NAV_ITEMS.
 */
export function QuickAccess() {
  const items = QUICK_ACCESS_IDS.map((id) =>
    NAV_ITEMS.find((item) => item.id === id)
  ).filter(Boolean);

  return (
    <div className={styles.grid}>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link key={item.id} to={item.path} className={styles.card}>
            <span className={styles.iconBox} aria-hidden="true">
              <Icon size={20} strokeWidth={2} />
            </span>
            <span className={styles.textWrap}>
              <span className={styles.label}>{item.label}</span>
              <span className={styles.desc}>{item.description}</span>
            </span>
            <ChevronRight
              size={16}
              className={styles.chevron}
              aria-hidden="true"
            />
          </Link>
        );
      })}
    </div>
  );
}
