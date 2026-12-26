import { NAV_ITEMS } from '../../constants/navigation';
import { NavLinkItem } from './NavLinkItem';
import styles from './DesktopNav.module.css';

export function DesktopNav() {
  return (
    <aside className={styles.sidebar} data-tour="desktop-nav" aria-label="Primary navigation">
      <nav className={styles.nav}>
        <ul className={styles.list}>
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <NavLinkItem item={item} />
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
