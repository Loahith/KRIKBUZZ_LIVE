import { NavLink } from 'react-router-dom';
import styles from './NavLinkItem.module.css';

/**
 * Reusable React Router navigation link shared across desktop sidebar and mobile drawer.
 */
export function NavLinkItem({ item, onClick, compact = false }) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onClick}
      className={({ isActive }) =>
        `${styles.link} ${compact ? styles.compact : ''} ${isActive ? styles.active : ''}`.trim()
      }
    >
      <Icon className={styles.icon} size={18} strokeWidth={2} aria-hidden="true" />
      <span className={styles.label}>{item.label}</span>
    </NavLink>
  );
}
