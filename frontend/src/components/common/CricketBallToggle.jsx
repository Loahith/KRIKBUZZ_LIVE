import { useId } from 'react';
import { Moon, Sun } from 'lucide-react';
import styles from './CricketBallToggle.module.css';

/**
 * Accessible switch using a detailed cricket ball as the sliding knob.
 * OFF = ball on the left (Light Mode)
 * ON  = ball on the right (Dark Mode)
 */
export function CricketBallToggle({
  checked,
  onChange,
  label = 'Toggle dark mode',
  showStateText = false,
  showThemeIcons = true,
}) {
  const gradientId = useId();

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        title={
          showThemeIcons
            ? checked
              ? 'Switch to light mode'
              : 'Switch to dark mode'
            : label
        }
        onClick={onChange}
        className={`${styles.track} ${checked ? styles.trackOn : styles.trackOff}`}
      >
        {showThemeIcons && (
          <>
            <span className={styles.trackIconLeft} aria-hidden="true">
              <Sun size={13} strokeWidth={2.2} />
            </span>
            <span className={styles.trackIconRight} aria-hidden="true">
              <Moon size={13} strokeWidth={2.2} />
            </span>
          </>
        )}

        <span
          className={`${styles.ballWrap} ${checked ? styles.ballOn : ''}`}
          aria-hidden="true"
        >
          <svg
            className={styles.ballSvg}
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <radialGradient
                id={gradientId}
                cx="34%"
                cy="28%"
                r="72%"
              >
                <stop offset="0%" stopColor="#F04646" />
                <stop offset="48%" stopColor="#D62828" />
                <stop offset="100%" stopColor="#7C1111" />
              </radialGradient>
            </defs>

            {/* Leather ball body */}
            <circle cx="18" cy="18" r="16.5" fill={`url(#${gradientId})`} />

            {/* Subtle specular shine */}
            <ellipse
              cx="13"
              cy="10.5"
              rx="5.5"
              ry="2.6"
              transform="rotate(-24 13 10.5)"
              fill="#FFFFFF"
              fillOpacity="0.22"
            />

            {/* Primary raised seam band (angled like a real bowled seam) */}
            <g transform="rotate(-18 18 18)">
              <rect
                x="15.3"
                y="1.2"
                width="5.4"
                height="33.6"
                rx="2.7"
                fill="#6B0F0F"
                fillOpacity="0.35"
              />
              {/* Center leather seam line */}
              <line
                x1="18"
                y1="1.8"
                x2="18"
                y2="34.2"
                stroke="#F7E7CE"
                strokeWidth="1.2"
                strokeOpacity="0.92"
              />
              {/* Left inner & outer white cotton stitching */}
              <line
                x1="15.7"
                y1="2.8"
                x2="15.7"
                y2="33.2"
                stroke="#FFFFFF"
                strokeWidth="1.15"
                strokeDasharray="2.1 2.1"
                strokeLinecap="round"
              />
              <line
                x1="13.9"
                y1="4.8"
                x2="13.9"
                y2="31.2"
                stroke="#FFFFFF"
                strokeWidth="0.95"
                strokeDasharray="1.8 2.2"
                strokeLinecap="round"
                strokeOpacity="0.88"
              />
              {/* Right inner & outer white cotton stitching */}
              <line
                x1="20.3"
                y1="2.8"
                x2="20.3"
                y2="33.2"
                stroke="#FFFFFF"
                strokeWidth="1.15"
                strokeDasharray="2.1 2.1"
                strokeLinecap="round"
              />
              <line
                x1="22.1"
                y1="4.8"
                x2="22.1"
                y2="31.2"
                stroke="#FFFFFF"
                strokeWidth="0.95"
                strokeDasharray="1.8 2.2"
                strokeLinecap="round"
                strokeOpacity="0.88"
              />
            </g>

            {/* Crisp rim */}
            <circle
              cx="18"
              cy="18"
              r="16.2"
              stroke="#151515"
              strokeOpacity="0.28"
              strokeWidth="1"
            />
          </svg>
        </span>
      </button>

      {showStateText && (
        <span className={styles.stateText}>
          {checked ? 'Dark Mode' : 'Light Mode'}
        </span>
      )}
    </div>
  );
}
