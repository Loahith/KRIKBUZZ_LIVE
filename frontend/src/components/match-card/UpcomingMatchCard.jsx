import { Calendar, Clock, MapPin } from 'lucide-react';
import { Badge } from '../common/Badge';
import { Card } from '../common/Card';
import { TeamBadge } from '../common/TeamBadge';
import styles from './UpcomingMatchCard.module.css';

export function UpcomingMatchCard({ match }) {
  return (
    <Card padding="md" className={styles.card}>
      <div className={styles.topRow}>
        <div className={styles.meta}>
          <Badge variant="blue">{match.format}</Badge>
          <span className={styles.status}>{match.status}</span>
        </div>
        <Badge variant="sample">SAMPLE</Badge>
      </div>

      <p className={styles.series}>{match.series}</p>

      <div className={styles.teams}>
        <div className={styles.teamLine}>
          <TeamBadge
            name={match.teamA.name}
            shortName={match.teamA.shortName}
            color={match.teamA.color}
            logoUrl={match.teamA.logoUrl}
            size="sm"
          />
          <span className={styles.teamName}>{match.teamA.name}</span>
        </div>

        <span className={styles.vs} aria-hidden="true">
          vs
        </span>

        <div className={styles.teamLine}>
          <TeamBadge
            name={match.teamB.name}
            shortName={match.teamB.shortName}
            color={match.teamB.color}
            logoUrl={match.teamB.logoUrl}
            size="sm"
          />
          <span className={styles.teamName}>{match.teamB.name}</span>
        </div>
      </div>

      <div className={styles.schedule}>
        <span className={styles.infoRow}>
          <Calendar size={13} aria-hidden="true" />
          {match.date}
        </span>
        <span className={styles.infoRow}>
          <Clock size={13} aria-hidden="true" />
          {match.time}
        </span>
        <span className={styles.infoRow}>
          <MapPin size={13} aria-hidden="true" />
          {match.venue}
        </span>
      </div>
    </Card>
  );
}
