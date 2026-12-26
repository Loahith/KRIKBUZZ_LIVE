import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Lightbulb,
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
    // Ignore restricted storage errors.
  }
}

const MARGIN = 16;
const CARD_WIDTH = 360;
const EST_CARD_HEIGHT = 250;

function computeTooltipStyle(rect) {
  if (!rect || typeof window === 'undefined') {
    return null;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(CARD_WIDTH, vw - MARGIN * 2);

  // Place cleanly below the highlighted target when space allows; otherwise above.
  const spaceBelow = vh - rect.bottom;
  const spaceAbove = rect.top;

  let top;
  if (spaceBelow >= EST_CARD_HEIGHT + 20) {
    top = rect.bottom + 14;
  } else if (spaceAbove >= EST_CARD_HEIGHT + 20) {
    top = rect.top - EST_CARD_HEIGHT - 14;
  } else {
    // Target is tall or viewport is short — pin tooltip cleanly at bottom-center.
    return {
      width: `${width}px`,
      left: `${Math.max(MARGIN, Math.round((vw - width) / 2))}px`,
      bottom: `${MARGIN}px`,
    };
  }

  const centeredLeft = rect.left + rect.width / 2 - width / 2;
  const left = Math.min(vw - width - MARGIN, Math.max(MARGIN, centeredLeft));

  return {
    width: `${width}px`,
    top: `${Math.max(MARGIN, Math.round(top))}px`,
    left: `${Math.round(left)}px`,
  };
}

/**
 * Crystal-clear, cross-page interactive Product Walkthrough.
 * Highlights exact compact DOM elements with a bright emerald/gold spotlight ring.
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

  // Auto-show welcome card once for first-time authenticated users.
  useEffect(() => {
    const saved = getStoredStatus();
    if (!saved) {
      const timer = window.setTimeout(() => setPhase('welcome'), 600);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, []);

  // Restart trigger from Header (?) button or Settings card.
  useEffect(() => {
    const onRestart = () => {
      returnRouteRef.current = location.pathname || '/';
      setStepIndex(0);
      setDontShowAgain(false);
      setPhase('welcome');
    };
    window.addEventListener(TOUR_START_EVENT, onRestart);
    return () => window.removeEventListener(TOUR_START_EVENT, onRestart);
  }, [location.pathname]);

  const finishAndClose = useCallback(
    (status, returnHome = false) => {
      setPhase('idle');
      setTargetRect(null);
      if (status) setStoredStatus(status);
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
    if (stepIndex > 0) setStepIndex((prev) => prev - 1);
  }, [stepIndex]);

  const measureCurrentTarget = useCallback((selector) => {
    if (!selector) return null;
    const el = document.querySelector(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return null;
    return {
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
      bottom: r.bottom,
      right: r.right,
    };
  }, []);

  // Navigate to step route, scroll target into view, and settle spotlight cleanly.
  useEffect(() => {
    if (phase !== 'tour' || !step) return undefined;

    if (step.route && location.pathname !== step.route) {
      setTargetRect(null);
      navigate(step.route);
    }

    let cancelled = false;
    let attempts = 0;
    let settleTimer = null;

    const findAndFocus = () => {
      if (cancelled) return;
      const el = step.selector ? document.querySelector(step.selector) : null;
      if (el) {
        const rect = measureCurrentTarget(step.selector);
        if (rect) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          setTargetRect(rect);
          // Re-measure after smooth scroll settles so the glowing ring locks dead-on.
          settleTimer = window.setTimeout(() => {
            if (!cancelled) {
              setTargetRect(measureCurrentTarget(step.selector));
            }
          }, 360);
          return;
        }
      }

      attempts += 1;
      if (attempts < 12) {
        window.setTimeout(findAndFocus, 100);
      } else {
        setTargetRect(null);
      }
    };

    const startTimer = window.setTimeout(findAndFocus, 100);
    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, [phase, step, location.pathname, navigate, measureCurrentTarget]);

  // Keep spotlight locked during resize or manual scroll.
  useLayoutEffect(() => {
    if (phase !== 'tour' || !step?.selector) return undefined;
    const sync = () => {
      const next = measureCurrentTarget(step.selector);
      if (next) setTargetRect(next);
    };
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('scroll', sync, { passive: true });
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync);
    };
  }, [phase, step, measureCurrentTarget]);

  // Keyboard support: Escape exits, ArrowRight/ArrowLeft steps.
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
            GUIDED TOUR • {TOUR_STEPS.length} STEPS
          </span>

          <h2 id="tour-welcome-title" className={styles.welcomeTitle}>
            Welcome to Krikbuzz Live!
          </h2>
          <p className={styles.welcomeSubtitle}>
            Your cricket experience, all in one place. Take a crystal-clear,
            step-by-step walkthrough across live scoring, bilingual audio
            commentary, predictions, fan chat, and AI Ask the Match.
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
            Restart this tour anytime from the <strong>(?) Help</strong> icon in
            the top header or from <strong>Settings</strong>.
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

  const pad = 6;
  const tooltipStyle = computeTooltipStyle(targetRect);

  return (
    <div className={styles.tourLayer} role="dialog" aria-modal="true" aria-label={step.title}>
      {targetRect ? (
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
        className={`${styles.tooltip} ${!tooltipStyle ? styles.tooltipCenter : ''}`}
        style={tooltipStyle || undefined}
      >
        <div className={styles.tooltipTop}>
          <span className={styles.stepPill}>
            {step.category} • Step {stepIndex + 1} of {TOUR_STEPS.length}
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

        {step.tip && (
          <p className={styles.tipBox}>
            <Lightbulb size={13} aria-hidden="true" />
            <span>{step.tip}</span>
          </p>
        )}

        {/* Clickable progress dots */}
        <div className={styles.dots} role="group" aria-label="Jump to tour step">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={`${styles.dot} ${idx === stepIndex ? styles.dotActive : idx < stepIndex ? styles.dotDone : ''}`}
              aria-label={`Go to step ${idx + 1}: ${s.title}`}
              aria-current={idx === stepIndex ? 'step' : undefined}
            />
          ))}
        </div>

        <div className={styles.tooltipActions}>
          <button
            type="button"
            className={styles.skipLink}
            onClick={() => finishAndClose('skipped', false)}
          >
            Skip Tour
          </button>

          <div className={styles.navBtns}>
            <button
              type="button"
              className={styles.navBtn}
              onClick={handlePrev}
              disabled={stepIndex === 0}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Previous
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
