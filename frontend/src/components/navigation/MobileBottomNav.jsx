import { Menu } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { MOBILE_BAR_ITEMS } from '../../constants/navigation';
import styles from './MobileBottomNav.module.css';

export function MobileBottomNav({ onOpenMore, isMoreOpen }) {
  return (
    <nav className={styles.bar} aria-label="Mobile quick navigation">
      <ul className={styles.list}>
        {MOBILE_BAR_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.id} className={styles.item}>
              <NavLink
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `${styles.link} ${isActive ? styles.active : ''}`.trim()
                }
              >
                <Icon size={20} strokeWidth={2} aria-hidden="true" />
                <span className={styles.label}>{item.shortLabel}</span>
              </NavLink>
            </li>
          );
        })}

        <li className={styles.item}>
          <button
            type="button"
            onClick={onOpenMore}
            aria-expanded={isMoreOpen}
            aria-controls="mobile-nav-drawer"
            className={`${styles.link} ${isMoreOpen ? styles.active : ''}`.trim()}
          >
            <Menu size={20} strokeWidth={2} aria-hidden="true" />
            <span className={styles.label}>More</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
