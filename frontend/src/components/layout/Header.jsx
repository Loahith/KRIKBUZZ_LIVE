import { useEffect, useRef, useState } from 'react';
import { Bell, HelpCircle, Home, LogOut, Menu, User, Volume2, VolumeX } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { triggerProductTour } from '../../data/tourSteps';
import { useAuth } from '../../hooks/useAuth';
import { useSettings } from '../../hooks/useSettings';
import { useTheme } from '../../hooks/useTheme';
import { formatTimeWithSettings } from '../../services/settingsService';
import {
  isCricketSoundEnabled,
  setCricketSoundEnabled,
} from '../../services/cricketSounds';
import { CricketBallToggle } from '../common/CricketBallToggle';
import styles from './Header.module.css';

const AUTH_PATHS = ['/login', '/signup', '/forgot-password'];

export function Header({ onOpenMenu, isMenuOpen, showMenuButton = true }) {
  const { isDark, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const {
    settings,
    notificationsFeed,
    unreadCount,
    markNotificationsRead,
    clearNotifications,
  } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const isOnAuthPage = AUTH_PATHS.includes(location.pathname);

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [sfxOn, setSfxOn] = useState(isCricketSoundEnabled);
  const notificationRef = useRef(null);

  const toggleSfx = () => {
    setSfxOn((prev) => {
      const next = !prev;
      setCricketSoundEnabled(next);
      return next;
    });
  };

  useEffect(() => {
    if (!isNotificationsOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setIsNotificationsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isNotificationsOpen]);

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  const firstName = user?.name?.split(' ')[0] || 'Account';

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.left}>
          {showMenuButton && (
            <button
              type="button"
              className={styles.menuButton}
              onClick={onOpenMenu}
              aria-label="Open navigation menu"
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav-drawer"
            >
              <Menu size={22} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}

          <Link to="/" className={styles.brand}>
            <img
              src="/icons/favicon.svg"
              alt=""
              className={styles.brandMark}
              width="30"
              height="30"
              aria-hidden="true"
            />
            <span className={styles.brandText}>
              <span className={styles.brandPrimary}>Krikbuzz</span>
              <span className={styles.brandAccent}>LIVE</span>
            </span>
          </Link>
        </div>

        <div className={styles.right}>
          <div className={styles.themeControl} data-tour="theme-toggle">
            <span className={styles.themeLabel} aria-hidden="true">
              {isDark ? 'Night' : 'Day'}
            </span>
            <CricketBallToggle
              checked={isDark}
              onChange={toggleTheme}
              label={isDark ? 'Switch to Day Match theme' : 'Switch to Night Match theme'}
            />
          </div>

          <button
            type="button"
            data-tour="sfx-toggle"
            className={styles.iconButton}
            onClick={toggleSfx}
            aria-label={sfxOn ? 'Mute cricket sound effects' : 'Enable cricket sound effects'}
            aria-pressed={sfxOn}
            title={sfxOn ? 'Cricket SFX: ON' : 'Cricket SFX: OFF'}
          >
            {sfxOn ? (
              <Volume2 size={18} strokeWidth={2.1} aria-hidden="true" />
            ) : (
              <VolumeX size={18} strokeWidth={2.1} aria-hidden="true" />
            )}
          </button>

          {isAuthenticated && (
            <button
              type="button"
              className={styles.iconButton}
              onClick={triggerProductTour}
              aria-label="Take interactive product tour"
              title="Take a Tour"
            >
              <HelpCircle size={18} strokeWidth={2.1} aria-hidden="true" />
            </button>
          )}

          <div className={styles.divider} aria-hidden="true" />

          <div className={styles.notificationWrap} ref={notificationRef}>
            <button
              type="button"
              className={styles.iconButton}
              onClick={() => {
                setIsNotificationsOpen((prev) => {
                  const next = !prev;
                  if (next) markNotificationsRead();
                  return next;
                });
              }}
              aria-label="Notifications"
              aria-expanded={isNotificationsOpen}
              aria-haspopup="dialog"
              title="Notifications"
            >
              <Bell size={19} strokeWidth={2.1} aria-hidden="true" />
              {unreadCount > 0 && (
                <span className={styles.unreadBadge} aria-label={`${unreadCount} unread alerts`}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div
                className={styles.popover}
                role="dialog"
                aria-label="Match notifications"
              >
                <div className={styles.popoverHeader}>
                  <p className={styles.popoverTitle}>Notifications</p>
                  {notificationsFeed.length > 0 && (
                    <button
                      type="button"
                      className={styles.clearBtn}
                      onClick={clearNotifications}
                    >
                      Clear
                    </button>
                  )}
                </div>

                {notificationsFeed.length === 0 ? (
                  <p className={styles.popoverText}>
                    No alerts yet for this session. Live wickets, boundaries,
                    and match results enabled in Settings will appear here.
                  </p>
                ) : (
                  <ul className={styles.alertList}>
                    {notificationsFeed.map((alert) => (
                      <li key={alert.id} className={styles.alertItem}>
                        <div className={styles.alertTop}>
                          <span
                            className={`${styles.alertKind} ${
                              styles[`kind${alert.kind}`] || ''
                            }`}
                          >
                            {alert.kind}
                          </span>
                          <span className={styles.alertTime}>
                            {formatTimeWithSettings(alert.createdAt, settings.timezone)}
                          </span>
                        </div>
                        <strong className={styles.alertTitle}>{alert.title}</strong>
                        <p className={styles.alertBody}>{alert.body}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {isAuthenticated ? (
            <div className={styles.authGroup}>
              <Link
                to="/profile"
                className={styles.profileLink}
                title="View profile"
              >
                <User size={16} strokeWidth={2.2} aria-hidden="true" />
                <span className={styles.userName}>{firstName}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className={styles.logoutBtn}
                aria-label="Log out"
                title="Log out"
              >
                <LogOut size={15} strokeWidth={2.2} aria-hidden="true" />
                <span className={styles.logoutLabel}>Logout</span>
              </button>
            </div>
          ) : isOnAuthPage ? (
            <div className={styles.authGroup}>
              <Link to="/" className={styles.loginBtn}>
                <Home size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>Home</span>
              </Link>
            </div>
          ) : (
            <div className={styles.authGroup}>
              <Link to="/login" className={styles.loginBtn}>
                Login
              </Link>
              <Link to="/signup" className={styles.signupBtn}>
                Signup
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
