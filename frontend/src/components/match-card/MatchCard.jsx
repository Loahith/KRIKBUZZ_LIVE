import { Badge } from '../common/Badge';
import { Card } from '../common/Card';
import { TeamBadge } from '../common/TeamBadge';
import styles from './MatchCard.module.css';

/**
 * Reusable card for completed / recent sample cricket matches.
 */
export function MatchCard({ match }) {
  return (
    <Card padding="md" className={styles.card}>
      <div className={styles.topRow}>
        <div className={styles.meta}>
          <Badge variant="neutral">{match.format}</Badge>
          <span className={styles.series}>{match.series}</span>
        </div>
        <Badge variant="sample">SAMPLE</Badge>
      </div>

      <div className={styles.teams}>
        <div className={styles.teamLine}>
          <div className={styles.teamLeft}>
            <TeamBadge
              name={match.teamA.name}
              shortName={match.teamA.shortName}
              color={match.teamA.color}
              logoUrl={match.teamA.logoUrl}
              size="sm"
            />
            <span className={styles.teamName}>{match.teamA.name}</span>
          </div>
          {match.teamA.score && (
            <span className={`${styles.score} tabular-nums`}>
              {match.teamA.score}
            </span>
          )}
        </div>

        <div className={styles.teamLine}>
          <div className={styles.teamLeft}>
            <TeamBadge
              name={match.teamB.name}
              shortName={match.teamB.shortName}
              color={match.teamB.color}
              logoUrl={match.teamB.logoUrl}
              size="sm"
            />
            <span className={styles.teamName}>{match.teamB.name}</span>
          </div>
          {match.teamB.score && (
            <span className={`${styles.score} tabular-nums`}>
              {match.teamB.score}
            </span>
          )}
        </div>
      </div>

      <div className={styles.footer}>
        <p className={styles.resultText}>{match.resultText}</p>
      </div>
    </Card>
  );
}
