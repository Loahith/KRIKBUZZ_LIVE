import { useEffect } from 'react';
import { X } from 'lucide-react';
import { NAV_ITEMS } from '../../constants/navigation';
import { useTheme } from '../../hooks/useTheme';
import { CricketBallToggle } from '../common/CricketBallToggle';
import { NavLinkItem } from '../navigation/NavLinkItem';
import styles from './MobileDrawer.module.css';

export function MobileDrawer({ isOpen, onClose }) {
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className={styles.root}>
      <div
        className={styles.backdrop}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="mobile-nav-drawer"
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-label="All navigation links"
      >
        <div className={styles.top}>
          <div className={styles.brandRow}>
            <img
              src="/icons/favicon.svg"
              alt=""
              width="26"
              height="26"
              aria-hidden="true"
            />
            <span className={styles.title}>Krikbuzz Live</span>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        <nav className={styles.nav} aria-label="Full navigation menu">
          <ul className={styles.list}>
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <NavLinkItem item={item} onClick={onClose} />
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.footer}>
          <span className={styles.footerLabel}>Theme</span>
          <CricketBallToggle
            checked={isDark}
            onChange={toggleTheme}
            label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          />
        </div>
      </aside>
    </div>
  );
}
