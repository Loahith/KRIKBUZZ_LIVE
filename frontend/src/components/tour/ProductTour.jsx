import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  RotateCcw,
  X,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  TOUR_START_EVENT,
  TOUR_STEPS,
  TOUR_STORAGE_KEY,
} from '../../data/tourSteps';
import styles from './ProductTour.module.css';

function getStoredStatus() {
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredStatus(value) {
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEY, value);
  } catch {
    // Ignore storage access errors in restricted browsers.
  }
}

const TOOLTIP_MARGIN = 14;
const DEFAULT_TOOLTIP_WIDTH = 340;
const DEFAULT_TOOLTIP_HEIGHT = 225;

function computeTooltipPosition(rect) {
  if (!rect || typeof window === 'undefined') {
    return { mode: 'center' };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(DEFAULT_TOOLTIP_WIDTH, vw - TOOLTIP_MARGIN * 2);

  // If the highlighted element spans most of the viewport (e.g., #main-content),
  // anchor the tooltip cleanly near the bottom-center so it never gets clipped.
  if (rect.height > vh * 0.65 || rect.width > vw * 0.85) {
    return {
      mode: 'floating',
      style: {
        width: `${width}px`,
        left: `${Math.max(TOOLTIP_MARGIN, Math.round((vw - width) / 2))}px`,
        bottom: `${TOOLTIP_MARGIN + 12}px`,
      },
    };
  }

  const spaceBelow = vh - rect.bottom;
  const spaceAbove = rect.top;
  const top =
    spaceBelow >= DEFAULT_TOOLTIP_HEIGHT + 24 || spaceBelow >= spaceAbove
      ? Math.min(vh - DEFAULT_TOOLTIP_HEIGHT - TOOLTIP_MARGIN, rect.bottom + 14)
      : Math.max(TOOLTIP_MARGIN, rect.top - DEFAULT_TOOLTIP_HEIGHT - 14);

  const centeredLeft = rect.left + rect.width / 2 - width / 2;
  const left = Math.min(
    vw - width - TOOLTIP_MARGIN,
    Math.max(TOOLTIP_MARGIN, centeredLeft)
  );

  return {
    mode: 'anchored',
    style: {
      width: `${width}px`,
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
    },
  };
}

/**
 * Interactive, cross-page Product Walkthrough & Spotlight Tour.
 * Uses real DOM elements, real routes, keyboard navigation, and safe persistence.
 */
export function ProductTour() {
  const navigate = useNavigate();
  const location = useLocation();

  const [phase, setPhase] = useState('idle'); // 'idle' | 'welcome' | 'tour' | 'complete'
  const [stepIndex, setStepIndex] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [targetRect, setTargetRect] = useState(null);

  const returnRouteRef = useRef('/');
  const step = TOUR_STEPS[stepIndex];

  // Auto-show welcome overlay once for first-time authenticated users.
  useEffect(() => {
    const saved = getStoredStatus();
    if (!saved) {
      const timer = window.setTimeout(() => {
        setPhase('welcome');
      }, 650);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, []);

  // Listen for manual restart triggers from Header Help button or Settings.
  useEffect(() => {
    const handleRestart = () => {
      returnRouteRef.current = location.pathname || '/';
      setStepIndex(0);
      setDontShowAgain(false);
      setPhase('welcome');
    };

    window.addEventListener(TOUR_START_EVENT, handleRestart);
    return () => window.removeEventListener(TOUR_START_EVENT, handleRestart);
  }, [location.pathname]);

  const finishAndClose = useCallback(
    (status, returnHome = false) => {
      setPhase('idle');
      setTargetRect(null);
      if (status) {
        setStoredStatus(status);
      }
      if (returnHome && returnRouteRef.current && location.pathname !== returnRouteRef.current) {
        navigate(returnRouteRef.current);
      }
    },
    [location.pathname, navigate]
  );

  const handleStartTour = useCallback(() => {
    returnRouteRef.current = location.pathname || '/';
    setStepIndex(0);
    setPhase('tour');
  }, [location.pathname]);

  const handleSkip = useCallback(() => {
    finishAndClose(dontShowAgain ? 'hidden' : 'skipped', false);
  }, [dontShowAgain, finishAndClose]);

  const handleNext = useCallback(() => {
    if (stepIndex >= TOUR_STEPS.length - 1) {
      setStoredStatus('completed');
      setTargetRect(null);
      setPhase('complete');
      return;
    }
    setStepIndex((prev) => prev + 1);
  }, [stepIndex]);

  const handlePrev = useCallback(() => {
    if (stepIndex > 0) {
      setStepIndex((prev) => prev - 1);
    }
  }, [stepIndex]);

  // Navigate to the current step's route before measuring its target element.
  useEffect(() => {
    if (phase !== 'tour' || !step) return undefined;

    if (step.route && location.pathname !== step.route) {
      setTargetRect(null);
      navigate(step.route);
    }

    let attempts = 0;
    let cancelled = false;

    const locateTarget = () => {
      if (cancelled) return;
      const el = step.selector ? document.querySelector(step.selector) : null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setTargetRect({
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            bottom: rect.bottom,
            right: rect.right,
          });
          return;
        }
      }

      attempts += 1;
      if (attempts < 10) {
        window.setTimeout(locateTarget, 120);
      } else {
        setTargetRect(null); // Graceful centered fallback when element is absent
      }
    };

    const initTimer = window.setTimeout(locateTarget, 100);
    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
    };
  }, [phase, step, location.pathname, navigate]);

  // Keep spotlight aligned on resize or scroll.
  useLayoutEffect(() => {
    if (phase !== 'tour' || !step?.selector) return undefined;

    const updateRect = () => {
      const el = document.querySelector(step.selector);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setTargetRect({
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          bottom: rect.bottom,
          right: rect.right,
        });
      }
    };

    window.addEventListener('resize', updateRect, { passive: true });
    window.addEventListener('scroll', updateRect, { passive: true });
    return () => {
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect);
    };
  }, [phase, step]);

  // Keyboard accessibility: Escape exits, ArrowRight/ArrowLeft navigates.
  useEffect(() => {
    if (phase === 'idle') return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        finishAndClose(phase === 'welcome' ? 'skipped' : 'completed', false);
      } else if (phase === 'tour' && e.key === 'ArrowRight') {
        handleNext();
      } else if (phase === 'tour' && e.key === 'ArrowLeft') {
        handlePrev();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, finishAndClose, handleNext, handlePrev]);

  if (phase === 'idle') return null;

  if (phase === 'welcome') {
    return (
      <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="tour-welcome-title">
        <div className={styles.welcomeCard}>
          <button
            type="button"
            className={styles.closeIconBtn}
            onClick={handleSkip}
            aria-label="Close welcome tour"
          >
            <X size={18} aria-hidden="true" />
          </button>

          <span className={styles.badge}>
            <Compass size={14} aria-hidden="true" />
            INTERACTIVE TOUR
          </span>

          <h2 id="tour-welcome-title" className={styles.welcomeTitle}>
            Welcome to Krikbuzz Live!
          </h2>
          <p className={styles.welcomeSubtitle}>
            Your cricket experience, all in one place. Take a quick guided walk
            through live scoring, bilingual audio commentary, predictions, fan
            chat, and AI Ask the Match.
          </p>

          <label className={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
            />
            <span>Don&apos;t show this welcome screen again</span>
          </label>

          <div className={styles.welcomeActions}>
            <button type="button" className={styles.primaryBtn} onClick={handleStartTour}>
              Start Tour
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className={styles.secondaryBtn} onClick={handleSkip}>
              Skip Tour
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'complete') {
    return (
      <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="tour-complete-title">
        <div className={styles.welcomeCard}>
          <span className={`${styles.badge} ${styles.badgeDone}`}>
            <CheckCircle2 size={14} aria-hidden="true" />
            TOUR COMPLETE
          </span>

          <h2 id="tour-complete-title" className={styles.welcomeTitle}>
            You&apos;re Ready for Match Day!
          </h2>
          <p className={styles.welcomeSubtitle}>
            You can restart this walkthrough anytime from the Help icon in the
            header or inside Settings.
          </p>

          <div className={styles.welcomeActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => finishAndClose('completed', true)}
            >
              Finish &amp; Return
            </button>
            <button type="button" className={styles.secondaryBtn} onClick={handleStartTour}>
              <RotateCcw size={15} aria-hidden="true" />
              Restart Tour
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Spotlight Tour Step
  const isFullViewportFallback = !targetRect;
  const pos = computeTooltipPosition(targetRect);
  const pad = 6;

  return (
    <div className={styles.tourLayer} role="dialog" aria-modal="true" aria-label={step.title}>
      {targetRect && pos.mode !== 'floating' ? (
        <div
          className={styles.spotlight}
          style={{
            top: `${Math.max(4, targetRect.top - pad)}px`,
            left: `${Math.max(4, targetRect.left - pad)}px`,
            width: `${Math.min(window.innerWidth - 8, targetRect.width + pad * 2)}px`,
            height: `${Math.min(window.innerHeight - 8, targetRect.height + pad * 2)}px`,
          }}
          aria-hidden="true"
        />
      ) : (
        <div className={styles.softDim} aria-hidden="true" />
      )}

      <div
        className={`${styles.tooltip} ${isFullViewportFallback ? styles.tooltipCenter : ''}`}
        style={isFullViewportFallback ? undefined : pos.style}
      >
        <div className={styles.tooltipTop}>
          <span className={styles.stepPill}>
            {step.category} • {stepIndex + 1} / {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            className={styles.exitBtn}
            onClick={() => finishAndClose('skipped', false)}
            aria-label="Exit tour"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <h3 className={styles.tooltipTitle}>{step.title}</h3>
        <p className={styles.tooltipDesc}>{step.description}</p>

        <div className={styles.progressTrack} aria-hidden="true">
          <span
            className={styles.progressFill}
            style={{ width: `${((stepIndex + 1) / TOUR_STEPS.length) * 100}%` }}
          />
        </div>

        <div className={styles.tooltipActions}>
          <button
            type="button"
            className={styles.skipLink}
            onClick={() => finishAndClose('skipped', false)}
          >
            Skip
          </button>

          <div className={styles.navBtns}>
            <button
              type="button"
              className={styles.navBtn}
              onClick={handlePrev}
              disabled={stepIndex === 0}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back
            </button>
            <button type="button" className={styles.nextBtn} onClick={handleNext}>
              {stepIndex === TOUR_STEPS.length - 1 ? 'Finish' : 'Next'}
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
