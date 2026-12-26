import { useEffect, useState } from 'react';
import styles from './CricketScrollBar.module.css';

/**
 * Cricket-pitch scroll progress indicator with a tiny rolling cricket ball.
 */
export function CricketScrollBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      if (total <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  if (progress <= 0.5) return null;

  return (
    <div className={styles.track} aria-hidden="true">
      <div className={styles.fill} style={{ width: `${progress}%` }}>
        <span
          className={styles.ball}
          style={{ transform: `translate(50%, -50%) rotate(${progress * 7.2}deg)` }}
        />
      </div>
    </div>
  );
}
