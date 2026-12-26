/**
 * Krikbuzz Live — Custom Cricket SVG Icon System
 * Consistent 24x24 viewBox, rounded caps/joins, strokeWidth=1.8.
 */

function IconBase({ size = 20, className = '', children, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function BatIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M14.5 3.5l6 6-9.2 9.2a2.1 2.1 0 0 1-3 0l-3-3a2.1 2.1 0 0 1 0-3l9.2-9.2Z" />
      <path d="M6.8 17.2 3.5 20.5" strokeWidth="2.4" />
      <path d="M13 5l6 6" />
    </IconBase>
  );
}

export function BallIcon(props) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M6.2 5.4c2.8 3.6 2.8 9.6 0 13.2" />
      <path d="M17.8 5.4c-2.8 3.6-2.8 9.6 0 13.2" />
      <path d="M9 12h.01M15 12h.01" strokeWidth="2" />
    </IconBase>
  );
}

export function WicketsIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M7 21V6M12 21V6M17 21V6" />
      <path d="M6 6h12" strokeWidth="2.2" />
      <path d="M5 21h14" />
    </IconBase>
  );
}

export function HelmetIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M4 13a8 8 0 0 1 15.2-3.4l.8 3.4H13l-2 4H6a2 2 0 0 1-2-2v-2Z" />
      <path d="M13 13h7v2a4 4 0 0 1-4 4h-3" />
      <path d="M13 16h6.5" />
    </IconBase>
  );
}

export function GlovesIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M7 11V6a1.5 1.5 0 0 1 3 0v4" />
      <path d="M10 10V4.5a1.5 1.5 0 0 1 3 0V10" />
      <path d="M13 10V5.5a1.5 1.5 0 0 1 3 0V12" />
      <path d="M16 11a1.5 1.5 0 0 1 3 0v4a5 5 0 0 1-5 5h-3a4 4 0 0 1-4-4v-5Z" />
      <path d="M9 16h6" />
    </IconBase>
  );
}

export function PadsIcon(props) {
  return (
    <IconBase {...props}>
      <rect x="4" y="4" width="6.5" height="16" rx="2.5" />
      <rect x="13.5" y="4" width="6.5" height="16" rx="2.5" />
      <path d="M4 9h6.5M4 14h6.5M13.5 9H20M13.5 14H20" />
    </IconBase>
  );
}

export function FieldIcon(props) {
  return (
    <IconBase {...props}>
      <ellipse cx="12" cy="12" rx="9.5" ry="7.5" />
      <ellipse cx="12" cy="12" rx="5.2" ry="4" strokeDasharray="2 2" />
      <rect x="10.8" y="9" width="2.4" height="6" rx="0.5" />
    </IconBase>
  );
}

export function UmpireIcon(props) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="6" r="2.5" />
      <path d="M8 21l1-6-3-4 2-1.5L11 12h2l3-2.5L18 11l-3 4 1 6" />
      <path d="M12 12v4" />
    </IconBase>
  );
}

export function BoundaryIcon(props) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="9" strokeDasharray="3 2" />
      <path d="M6 16c2.8-4.5 7.5-7 12-7" />
      <path d="M15 6l3 3-3 3" />
    </IconBase>
  );
}

export function FourIcon(props) {
  return (
    <IconBase {...props}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M13 16V8l-4 5h6" strokeWidth="2.1" />
    </IconBase>
  );
}

export function SixIcon(props) {
  return (
    <IconBase {...props}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M14.5 9.5a2.5 2.5 0 0 0-4.5 1.5v2.5a2.5 2.5 0 1 0 5 0 2 2 0 0 0-2-2h-3" strokeWidth="2" />
    </IconBase>
  );
}

export function RunOutIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M8 20V8M12 20V9M16 20l2-11" />
      <path d="M10 6l5-2" strokeWidth="2.1" />
      <path d="M4 13h4" />
    </IconBase>
  );
}

export function BowlingIcon(props) {
  return (
    <IconBase {...props}>
      <circle cx="16.5" cy="7.5" r="3" />
      <path d="M4 18c4-5 7-7 10-8" strokeDasharray="2 2" />
      <path d="M5 13c2-2 4-3 6-3" />
    </IconBase>
  );
}

export function CommentaryMicIcon(props) {
  return (
    <IconBase {...props}>
      <rect x="9" y="3" width="6" height="10" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3M8 21h8" />
    </IconBase>
  );
}

export function TrophyIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
      <path d="M12 14v4M8 21h8M10 18h4" />
    </IconBase>
  );
}

export function ScoreboardIcon(props) {
  return (
    <IconBase {...props}>
      <rect x="3" y="4" width="18" height="14" rx="2" />
      <path d="M7 9h4M7 13h6M15 9h2M15 13h2" />
      <path d="M9 18l-1 3M15 18l1 3" />
    </IconBase>
  );
}

export function AnalyticsIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M4 20h16" />
      <path d="M7 16v-4M12 16V8M17 16v-6" strokeWidth="2.4" />
      <path d="M6 10l5-4 6 3" />
    </IconBase>
  );
}
