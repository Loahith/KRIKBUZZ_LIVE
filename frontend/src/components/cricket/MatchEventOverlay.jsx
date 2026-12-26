import { useEffect, useMemo, useRef, useState } from 'react';
import { useMatch } from '../../hooks/useMatch';
import { playCricketEventSound } from '../../services/cricketSounds';
import styles from './MatchEventOverlay.module.css';

const POPUP_IMAGES = {
  six: { src: '/images/event-six.png', alt: 'SIX!' },
  four: { src: '/images/event-four.png', alt: 'FOUR!' },
  wicket: { src: '/images/event-wicket.png', alt: 'WICKET!' },
  indiaWins: { src: '/images/event-india-wins.png', alt: 'INDIA WINS!' },
  australiaWins: { src: '/images/event-australia-wins.png', alt: 'AUSTRALIA WINS!' },
};

const CONFETTI_COLORS = [
  '#F4B400',
  '#D62828',
  '#2457A6',
  '#157A4A',
  '#FF6B35',
  '#FFFFFF',
  '#00C2FF',
  '#FF3CAC',
];

function createConfettiPieces(count = 30) {
  return Array.from({ length: count }, (_, idx) => {
    const angle = (Math.PI * 2 * idx) / count + (idx % 3 === 0 ? 0.08 : -0.06);
    const radius = 155 + (idx % 5) * 38;
    const tx = Math.round(Math.cos(angle) * radius);
    const ty = Math.round(Math.sin(angle) * radius - 45);
    const rot = (idx % 2 === 0 ? 1 : -1) * (240 + (idx % 4) * 110);
    const delay = (idx % 6) * 0.025;
    const width = idx % 3 === 0 ? 12 : 8;
    const height = idx % 3 === 0 ? 6 : 12;
    const color = CONFETTI_COLORS[idx % CONFETTI_COLORS.length];
    return { id: idx, tx, ty, rot, delay, width, height, color };
  });
}

function resolveWinnerKind(matchState) {
  const battingName = String(matchState?.battingTeam?.name || '').toLowerCase();
  const bowlingName = String(matchState?.bowlingTeam?.name || '').toLowerCase();
  const resultText = String(matchState?.inningsResult || '').toLowerCase();

  if (resultText.includes('india')) return 'indiaWins';
  if (resultText.includes('australia')) return 'australiaWins';

  const chased =
    matchState?.target && (matchState?.score?.runs ?? 0) >= matchState.target;
  const winnerName = chased ? battingName : bowlingName;
  if (winnerName.includes('india')) return 'indiaWins';
  if (winnerName.includes('australia')) return 'australiaWins';
  return 'indiaWins';
}

/**
 * Real-event center pop-up overlay with transparent PNGs + party popper confetti.
 * NEVER triggers fake or random events — strictly reacts to persisted matchState.latestBall.seq.
 */
export function MatchEventOverlay() {
  const { matchState } = useMatch();
  const [banner, setBanner] = useState(null);
  const lastSeqRef = useRef(0);
  const milestonesRef = useRef(new Set());
  const hideTimerRef = useRef(null);

  const confettiPieces = useMemo(() => createConfettiPieces(32), []);

  const showBanner = (payload, durationMs = 2100) => {
    setBanner({ ...payload, triggerId: Date.now() });
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setBanner(null), durationMs);
  };

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const latest = matchState?.latestBall;
    const seq = Number(latest?.seq) || 0;
    if (!seq || seq <= lastSeqRef.current) return;

    if (lastSeqRef.current === 0) {
      lastSeqRef.current = seq;
      return;
    }
    lastSeqRef.current = seq;

    const label = String(latest.label || '').toUpperCase();

    if (matchState.inningsStatus === 'completed' && matchState.innings === 2) {
      const winnerKind = resolveWinnerKind(matchState);
      playCricketEventSound('SIX');
      showBanner(
        {
          kind: winnerKind,
          isCenterGraphic: true,
          image: POPUP_IMAGES[winnerKind],
          caption: matchState.inningsResult || '',
        },
        3600
      );
      return;
    }

    if (label === 'WICKET') {
      playCricketEventSound('WICKET');
      showBanner(
        {
          kind: 'wicket',
          isCenterGraphic: true,
          image: POPUP_IMAGES.wicket,
          caption: '',
        },
        2200
      );
      return;
    }

    if (label === 'SIX') {
      playCricketEventSound('SIX');
      showBanner(
        {
          kind: 'six',
          isCenterGraphic: true,
          image: POPUP_IMAGES.six,
          caption: '',
        },
        2200
      );
      return;
    }

    if (label === 'FOUR') {
      playCricketEventSound('FOUR');
      showBanner(
        {
          kind: 'four',
          isCenterGraphic: true,
          image: POPUP_IMAGES.four,
          caption: '',
        },
        2000
      );
      return;
    }

    const striker = matchState.batters?.[matchState.striker];
    if (striker && striker.runs >= 50) {
      const tier = striker.runs >= 100 ? 100 : 50;
      const key = `${matchState.cycleNumber || 1}-${matchState.innings}-${striker.name}-${tier}`;
      if (!milestonesRef.current.has(key)) {
        milestonesRef.current.add(key);
        showBanner(
          {
            kind: 'milestone',
            isCenterGraphic: false,
            title: tier === 100 ? 'CENTURY! 100' : 'FIFTY! 50',
            subtitle: `${striker.name} (${striker.runs} off ${striker.balls})`,
          },
          2600
        );
        return;
      }
    }

    if (label.startsWith('WD') || label === 'WIDE') {
      showBanner(
        {
          kind: 'wide',
          isCenterGraphic: false,
          title: 'WIDE BALL',
          subtitle: 'Umpire arms wide — +1 extra',
        },
        1500
      );
    } else if (label.startsWith('NB') || label === 'NO BALL') {
      showBanner(
        {
          kind: 'noball',
          isCenterGraphic: false,
          title: 'NO BALL!',
          subtitle: 'Free hit coming up',
        },
        1600
      );
    }
  }, [matchState]);

  if (!banner) return null;

  if (banner.isCenterGraphic && banner.image) {
    const isVictory =
      banner.kind === 'indiaWins' || banner.kind === 'australiaWins';
    return (
      <div
        key={banner.triggerId}
        className={styles.centerOverlay}
        role="status"
        aria-live="polite"
      >
        <div className={styles.confettiBurst} aria-hidden="true">
          {confettiPieces.map((p) => (
            <span
              key={p.id}
              className={styles.confettiPiece}
              style={{
                '--tx': `${p.tx}px`,
                '--ty': `${p.ty}px`,
                '--rot': `${p.rot}deg`,
                '--delay': `${p.delay}s`,
                width: `${p.width}px`,
                height: `${p.height}px`,
                backgroundColor: p.color,
              }}
            />
          ))}
        </div>

        <div className={`${styles.burstWrap} ${isVictory ? styles.victoryWrap : ''}`}>
          <img
            src={banner.image.src}
            alt={banner.image.alt}
            className={styles.burstImage}
          />
          {banner.caption && (
            <p className={styles.victoryCaption}>{banner.caption}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.overlay} role="status" aria-live="polite">
      <div className={`${styles.card} ${styles[banner.kind] || ''}`}>
        <div className={styles.visual} aria-hidden="true">
          {(banner.kind === 'wide' || banner.kind === 'noball') && (
            <span className={styles.umpireDot} />
          )}
        </div>
        <div className={styles.copy}>
          <strong className={styles.title}>{banner.title}</strong>
          <span className={styles.subtitle}>{banner.subtitle}</span>
        </div>
      </div>
    </div>
  );
}
