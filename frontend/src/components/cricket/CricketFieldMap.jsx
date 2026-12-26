import { useState } from 'react';
import { Card } from '../common/Card';
import { FieldIcon } from './CricketIcons';
import styles from './CricketFieldMap.module.css';

const FIELDERS = [
  { id: 'wk', name: 'Wicketkeeper', x: 150, y: 196, desc: 'Guarding behind the stumps for edges and stumpings.' },
  { id: 'slip', name: 'First Slip', x: 126, y: 192, desc: 'Close catcher waiting for outside edges.' },
  { id: 'point', name: 'Backward Point', x: 96, y: 132, desc: 'Stops square cuts and saves quick singles.' },
  { id: 'cover', name: 'Extra Cover', x: 102, y: 90, desc: 'Key ring fielder protecting the off-side drive.' },
  { id: 'midoff', name: 'Mid-Off', x: 134, y: 66, desc: 'Straight off-side catcher inside the 30-yard circle.' },
  { id: 'midon', name: 'Mid-On', x: 168, y: 66, desc: 'Saves straight drives on the leg side.' },
  { id: 'midwkt', name: 'Mid-Wicket', x: 204, y: 108, desc: 'Protects pulls and flicks through the leg side.' },
  { id: 'longon', name: 'Long-On', x: 198, y: 34, desc: 'Deep boundary rider watching for big straight sixes.' },
  { id: 'fineleg', name: 'Deep Fine Leg', x: 244, y: 174, desc: 'Guards the boundary behind square on the leg side.' },
];

/**
 * Interactive top-view SVG cricket field map showing live Powerplay/ring context.
 */
export function CricketFieldMap({ isPowerplay = false }) {
  const [selected, setSelected] = useState(FIELDERS[0]);

  return (
    <Card padding="lg" className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleWrap}>
          <FieldIcon size={19} className={styles.icon} />
          <h3 className={styles.title}>Interactive Field View</h3>
        </div>
        <span className={`${styles.badge} ${isPowerplay ? styles.powerplay : ''}`}>
          {isPowerplay ? 'POWERPLAY RING (2 Outside)' : 'OPEN FIELD (Up to 5 Outside)'}
        </span>
      </div>

      <div className={styles.body}>
        <svg viewBox="0 0 300 240" className={styles.field} role="img" aria-label="Top-view cricket field">
          {/* Outfield grass */}
          <ellipse cx="150" cy="120" rx="138" ry="108" fill="#157A4A" stroke="#F4B400" strokeWidth="3" />
          {/* Subtle grass mowing bands */}
          <ellipse cx="150" cy="120" rx="112" ry="86" fill="#1A8853" opacity="0.55" />
          {/* 30-yard circle */}
          <ellipse
            cx="150"
            cy="120"
            rx="72"
            ry="58"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeDasharray="5 4"
            opacity="0.82"
          />
          {/* Pitch strip */}
          <rect x="141" y="88" width="18" height="64" rx="2" fill="#E3CE9E" stroke="#C7AD74" strokeWidth="1" />
          {/* Crease lines */}
          <line x1="138" y1="96" x2="162" y2="96" stroke="#FFFFFF" strokeWidth="1.4" />
          <line x1="138" y1="144" x2="162" y2="144" stroke="#FFFFFF" strokeWidth="1.4" />
          {/* Interactive Fielders */}
          {FIELDERS.map((f) => {
            const active = selected?.id === f.id;
            return (
              <g
                key={f.id}
                className={styles.fielder}
                onClick={() => setSelected(f)}
                role="button"
                tabIndex={0}
                aria-label={f.name}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelected(f);
                  }
                }}
              >
                <circle
                  cx={f.x}
                  cy={f.y}
                  r={active ? 9 : 6.5}
                  fill={active ? '#F4B400' : '#D62828'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>

        <div className={styles.infoPanel}>
          <span className={styles.infoLabel}>Selected Position</span>
          <strong className={styles.infoName}>{selected.name}</strong>
          <p className={styles.infoDesc}>{selected.desc}</p>
          <p className={styles.hint}>Tap any red marker on the field to inspect its role.</p>
        </div>
      </div>
    </Card>
  );
}
