import { useEffect, useRef, useState } from 'react';
import styles from './CricketCursor.module.css';

const INTERACTIVE_SELECTOR = 'a, button, [role="button"], [role="switch"], [role="tab"]';
const TEXT_INPUT_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"]';

/**
 * Custom desktop-only cricket-ball cursor.
 * - Never blocks clicks (pointer-events: none)
 * - Auto-disabled on touch devices and over text inputs/selects
 * - Subtle rolling rotation on movement & bounce on buttons/links
 * - Respects prefers-reduced-motion and app Reduced Motion setting
 */
export function CricketCursor() {
  const [enabled, setEnabled] = useState(false);
  const [hoverMode, setHoverMode] = useState('default');
  const [pressed, setPressed] = useState(false);
  const [hidden, setHidden] = useState(true);

  const cursorRef = useRef(null);
  const angleRef = useRef(0);
  const lastPosRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.getAttribute('data-reduced-motion') === 'true';

    if (!finePointer || reduced) {
      document.documentElement.removeAttribute('data-cricket-cursor');
      setEnabled(false);
      return undefined;
    }

    document.documentElement.setAttribute('data-cricket-cursor', 'true');
    setEnabled(true);

    const handleMove = (e) => {
      const dx = e.clientX - lastPosRef.current.x;
      const dy = e.clientY - lastPosRef.current.y;
      lastPosRef.current = { x: e.clientX, y: e.clientY };

      angleRef.current = (angleRef.current + (dx + dy) * 0.9) % 360;

      const el = cursorRef.current;
      if (el) {
        el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
        const ball = el.firstElementChild;
        if (ball) {
          ball.style.transform = `translate(-50%, -50%) rotate(${angleRef.current}deg)`;
        }
      }

      const target = e.target;
      if (target instanceof Element) {
        if (target.closest(TEXT_INPUT_SELECTOR)) {
          setHidden(true);
          return;
        }
        setHidden(false);
        if (target.closest('button, [role="button"], [role="switch"]')) {
          setHoverMode('button');
        } else if (target.closest(INTERACTIVE_SELECTOR)) {
          setHoverMode('link');
        } else {
          setHoverMode('default');
        }
      }
    };

    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);
    const handleLeave = () => setHidden(true);

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleDown, { passive: true });
    window.addEventListener('mouseup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      document.documentElement.removeAttribute('data-cricket-cursor');
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      className={`${styles.cursorWrap} ${hidden ? styles.hidden : ''}`}
      aria-hidden="true"
    >
      <span
        className={`${styles.ball} ${
          hoverMode === 'button'
            ? styles.hoverButton
            : hoverMode === 'link'
              ? styles.hoverLink
              : ''
        } ${pressed ? styles.pressed : ''}`}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" className={styles.svg}>
          <circle cx="12" cy="12" r="10" fill="#D62828" stroke="#7F1010" strokeWidth="1.4" />
          <path
            d="M7 5.2C10.2 9.2 10.2 14.8 7 18.8"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.3"
            strokeDasharray="1.8 1.5"
            strokeLinecap="round"
          />
          <path
            d="M17 5.2C13.8 9.2 13.8 14.8 17 18.8"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.3"
            strokeDasharray="1.8 1.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </div>
  );
}
