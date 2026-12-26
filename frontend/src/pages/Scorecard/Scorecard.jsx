import { Card } from '../../components/common/Card';
import { PageHeader } from '../../components/common/PageHeader';
import { BattingScorecard } from '../../components/match-centre/BattingScorecard';
import { BowlingScorecard } from '../../components/match-centre/BowlingScorecard';
import { MatchScoreboard } from '../../components/match-centre/MatchScoreboard';
import { useMatch } from '../../hooks/useMatch';
import styles from './Scorecard.module.css';

export function Scorecard() {
  const { matchState } = useMatch();

  return (
    <div className={styles.page}>
      <PageHeader
        title="Scorecard"
        subtitle={`${matchState.battingTeam.name} vs ${matchState.bowlingTeam.name} • ${matchState.format}`}
        badgeText="Live Engine"
      />

      <MatchScoreboard match={matchState} />

      <BattingScorecard match={matchState} />

      <BowlingScorecard match={matchState} />

      {matchState.fallOfWickets.length > 0 && (
        <Card padding="lg" className={styles.fowCard}>
          <h3 className={styles.fowTitle}>Fall of Wickets</h3>
          <div className={styles.fowList}>
            {matchState.fallOfWickets.map((fow) => (
              <span key={fow.wicketNumber} className={styles.fowItem}>
                <strong>
                  {fow.wicketNumber}-{fow.runs}
                </strong>{' '}
                ({fow.batter}, {fow.overs} ov)
              </span>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
