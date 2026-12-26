import { Card } from '../common/Card';
import styles from './BallTimeline.module.css';

function getChipClass(label) {
  if (label === 'WICKET') return styles.chipWicket;
  if (label === 'FOUR') return styles.chipFour;
  if (label === 'SIX') return styles.chipSix;
  if (label.startsWith('WD') || label === 'WIDE') return styles.chipExtra;
  if (label.startsWith('NB') || label === 'NO BALL') return styles.chipNoBall;
  if (label.startsWith('B') || label.startsWith('LB')) return styles.chipExtra;
  if (label === 'DOT') return styles.chipDot;
  return styles.chipRun;
}

function getSummaryToken(label) {
  if (label === 'DOT') return '0';
  if (label === 'FOUR') return '4';
  if (label === 'SIX') return '6';
  if (label === 'WICKET') return 'W';
  return label;
}

function groupBallsByOver(balls) {
  const groups = [];
  const groupMap = new Map();

  // Iterate newest-first so newest over and newest ball sit at the top.
  for (let i = balls.length - 1; i >= 0; i -= 1) {
    const ball = balls[i];
    const innings = ball.innings ?? 1;
    const overIndex = Number.isFinite(ball.over) ? ball.over : 0;
    const key = `${innings}-${overIndex}`;

    let group = groupMap.get(key);
    if (!group) {
      group = {
        key,
        innings,
        overNumber: overIndex + 1,
        bowler: ball.bowler,
        runs: 0,
        wickets: 0,
        balls: [],
      };
      groupMap.set(key, group);
      groups.push(group);
    }

    group.runs += ball.totalRuns || 0;
    if (ball.wicket) {
      group.wickets += 1;
    }
    group.balls.push(ball);
  }

  return groups;
}

export function BallTimeline({ balls }) {
  const latestSeq = balls.at(-1)?.seq;
  const overGroups = groupBallsByOver(balls);

  return (
    <Card padding="none" className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title}>Ball-by-Ball Timeline</h3>
        <span className={styles.count}>
          {overGroups.length} over{overGroups.length === 1 ? '' : 's'} • {balls.length} deliveries
        </span>
      </div>

      {overGroups.length === 0 ? (
        <div className={styles.empty}>Waiting for the first delivery of the match…</div>
      ) : (
        <div className={styles.overList}>
          {overGroups.map((group) => {
            const chronological = [...group.balls].reverse();
            return (
              <section key={group.key} className={styles.overSection}>
                <div className={styles.overHeader}>
                  <div className={styles.overMeta}>
                    <span className={styles.overBadge}>OVER {group.overNumber}</span>
                    <span className={styles.inningsTag}>INN {group.innings}</span>
                    <span className={styles.bowlerName}>{group.bowler}</span>
                  </div>

                  <div className={styles.overSummary}>
                    <div className={styles.miniRow} aria-label={`Over ${group.overNumber} balls`}>
                      {chronological.map((b) => (
                        <span
                          key={b.seq}
                          className={`${styles.miniChip} ${getChipClass(b.label)}`}
                        >
                          {getSummaryToken(b.label)}
                        </span>
                      ))}
                    </div>
                    <span className={`${styles.overTotals} tabular-nums`}>
                      {group.runs} run{group.runs === 1 ? '' : 's'}
                      {group.wickets > 0 ? ` • ${group.wickets} wkt` : ''}
                    </span>
                  </div>
                </div>

                <ul className={styles.list}>
                  {group.balls.map((ball) => {
                    const isLatest = ball.seq === latestSeq;
                    return (
                      <li
                        key={ball.seq}
                        className={`${styles.item} ${isLatest ? styles.latest : ''}`}
                      >
                        <div className={styles.leftCol}>
                          <span className={`${styles.overNum} tabular-nums`}>
                            {ball.displayBall}
                          </span>
                          <span className={`${styles.chip} ${getChipClass(ball.label)}`}>
                            {ball.label}
                          </span>
                        </div>

                        <div className={styles.body}>
                          <div className={styles.topLine}>
                            <span className={styles.matchup}>
                              {ball.bowler} to <strong>{ball.batter}</strong>
                            </span>
                            <span className={`${styles.runsTag} tabular-nums`}>
                              {ball.totalRuns} run{ball.totalRuns === 1 ? '' : 's'}
                              {ball.extras.total > 0 ? ` (${ball.extras.total} ex)` : ''}
                            </span>
                          </div>
                          <p className={styles.commentary}>{ball.commentary}</p>
                          {ball.wicket && (
                            <p className={styles.wicketNote}>
                              WICKET: {ball.wicket.batterOut} ({ball.wicket.dismissal})
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </Card>
  );
}
