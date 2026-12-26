import { formatRate } from '../../services/scoringEngine/index.js';
import { Card } from '../common/Card';
import styles from './ScorecardTable.module.css';

export function BowlingScorecard({ match }) {
  const bowlerList = Object.values(match.bowlers);

  return (
    <Card padding="none" className={styles.card}>
      <div className={styles.cardHeader}>
        <h3 className={styles.title}>{match.bowlingTeam.name} Bowling</h3>
        <span className={styles.summary}>{bowlerList.length} bowlers</span>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Bowler</th>
              <th className={styles.num}>O</th>
              <th className={styles.num}>M</th>
              <th className={styles.num}>R</th>
              <th className={styles.num}>W</th>
              <th className={styles.num}>Econ</th>
              <th className={styles.num}>WD</th>
              <th className={styles.num}>NB</th>
            </tr>
          </thead>
          <tbody>
            {bowlerList.map((bowler) => {
              const isCurrent = bowler.name === match.currentBowler;
              return (
                <tr key={bowler.name} className={isCurrent ? styles.activeRow : ''}>
                  <td className={styles.playerCell}>
                    <span className={styles.playerName}>{bowler.name}</span>
                    {isCurrent && (
                      <span className={styles.strikerBadge} title="Current bowler">
                        •
                      </span>
                    )}
                  </td>
                  <td className={`${styles.num} tabular-nums`}>{bowler.overs}</td>
                  <td className={`${styles.num} tabular-nums`}>{bowler.maidens}</td>
                  <td className={`${styles.num} tabular-nums`}>
                    {bowler.runsConceded}
                  </td>
                  <td className={`${styles.num} ${styles.bold} tabular-nums`}>
                    {bowler.wickets}
                  </td>
                  <td className={`${styles.num} tabular-nums`}>
                    {formatRate(bowler.economy)}
                  </td>
                  <td className={`${styles.num} tabular-nums`}>{bowler.wides}</td>
                  <td className={`${styles.num} tabular-nums`}>{bowler.noBalls}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
