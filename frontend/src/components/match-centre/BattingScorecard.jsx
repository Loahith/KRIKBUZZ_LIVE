import { formatRate } from '../../services/scoringEngine/index.js';
import { Card } from '../common/Card';
import styles from './ScorecardTable.module.css';

export function BattingScorecard({ match }) {
  const { battingOrder, batters, striker, extras, score } = match;
  const batted = battingOrder
    .map((name) => batters[name])
    .filter((b) => b && b.hasBatted);
  const yetToBat = battingOrder
    .map((name) => batters[name])
    .filter((b) => b && !b.hasBatted);

  return (
    <Card padding="none" className={styles.card}>
      <div className={styles.cardHeader}>
        <h3 className={styles.title}>{match.battingTeam.name} Batting</h3>
        <span className={`${styles.summary} tabular-nums`}>
          {score.runs}/{score.wickets} ({score.overs} ov)
        </span>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Batter</th>
              <th>Dismissal</th>
              <th className={styles.num}>R</th>
              <th className={styles.num}>B</th>
              <th className={styles.num}>4s</th>
              <th className={styles.num}>6s</th>
              <th className={styles.num}>SR</th>
            </tr>
          </thead>
          <tbody>
            {batted.map((batter) => {
              const isStriker = batter.name === striker && !batter.isOut;
              return (
                <tr key={batter.name} className={isStriker ? styles.activeRow : ''}>
                  <td className={styles.playerCell}>
                    <span className={styles.playerName}>{batter.name}</span>
                    {isStriker && (
                      <span className={styles.strikerBadge} title="On strike">
                        *
                      </span>
                    )}
                  </td>
                  <td className={styles.dismissalCell}>
                    {batter.isOut ? batter.dismissal : 'not out'}
                  </td>
                  <td className={`${styles.num} ${styles.bold} tabular-nums`}>
                    {batter.runs}
                  </td>
                  <td className={`${styles.num} tabular-nums`}>{batter.balls}</td>
                  <td className={`${styles.num} tabular-nums`}>{batter.fours}</td>
                  <td className={`${styles.num} tabular-nums`}>{batter.sixes}</td>
                  <td className={`${styles.num} tabular-nums`}>
                    {formatRate(batter.strikeRate)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className={styles.metaFooter}>
        <div className={styles.metaRow}>
          <span className={styles.metaLabel}>Extras</span>
          <span className={`${styles.metaValue} tabular-nums`}>
            <strong>{extras.total}</strong> (WD {extras.wide}, NB {extras.noBall}, B{' '}
            {extras.bye}, LB {extras.legBye})
          </span>
        </div>
        <div className={styles.metaRow}>
          <span className={styles.metaLabel}>Total</span>
          <span className={`${styles.metaValue} tabular-nums`}>
            <strong>
              {score.runs}/{score.wickets}
            </strong>{' '}
            ({score.overs} Overs, RR {formatRate(score.runRate)})
          </span>
        </div>
        {yetToBat.length > 0 && (
          <div className={styles.metaRow}>
            <span className={styles.metaLabel}>Yet to bat</span>
            <span className={styles.metaValue}>
              {yetToBat.map((p) => p.name).join(', ')}
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
