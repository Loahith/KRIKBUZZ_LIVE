import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useMatch } from '../../hooks/useMatch';
import { IntroPage } from '../../pages/Intro/IntroPage';
import { CricketCursor } from '../cricket/CricketCursor';
import { CricketScrollBar } from '../cricket/CricketScrollBar';
import { MatchEventOverlay } from '../cricket/MatchEventOverlay';
import { ProductTour } from '../tour/ProductTour';
import { LiveScoreBanner } from '../live-banner/LiveScoreBanner';
import { DesktopNav } from '../navigation/DesktopNav';
import { MobileBottomNav } from '../navigation/MobileBottomNav';
import { Header } from './Header';
import { MobileDrawer } from './MobileDrawer';
import styles from './AppLayout.module.css';

/**
 * Shared shell across every route.
 * Renders the full-bleed cinematic IntroPage on "/" when logged out,
 * and shows the authenticated match hub layout (Header, LiveScoreBanner, sidebar) once logged in.
 */
const AUTH_PATHS = ['/login', '/signup', '/forgot-password'];

export function AppLayout() {
  const { isAuthenticated } = useAuth();
  const { bannerMatch } = useMatch();
  const location = useLocation();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const isAuthPage = AUTH_PATHS.includes(location.pathname);

  if (!isAuthenticated && location.pathname === '/') {
    return (
      <>
        <CricketScrollBar />
        <CricketCursor />
        <IntroPage />
      </>
    );
  }

  return (
    <div className={styles.shell}>
      <CricketScrollBar />
      <CricketCursor />
      <MatchEventOverlay />
      {isAuthenticated && <ProductTour />}
      <a href="#main-content" className="sr-only">
        Skip to main content
      </a>

      <div className={styles.stickyTop}>
        <Header
          onOpenMenu={() => setIsDrawerOpen(true)}
          isMenuOpen={isDrawerOpen}
          showMenuButton={isAuthenticated}
        />
        <LiveScoreBanner match={bannerMatch} />
      </div>

      <div className={styles.body}>
        {isAuthenticated && <DesktopNav />}

        <main
          id="main-content"
          className={`${styles.main} ${isAuthPage ? styles.authMain : ''}`.trim()}
        >
          <div className={isAuthPage ? styles.authContainer : styles.container}>
            <Outlet />
          </div>
        </main>
      </div>

      {isAuthenticated && (
        <>
          <MobileBottomNav
            onOpenMore={() => setIsDrawerOpen(true)}
            isMoreOpen={isDrawerOpen}
          />
          <MobileDrawer
            isOpen={isDrawerOpen}
            onClose={() => setIsDrawerOpen(false)}
          />
        </>
      )}
    </div>
  );
}
