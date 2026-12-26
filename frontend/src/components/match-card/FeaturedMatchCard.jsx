import { ArrowRight } from 'lucide-react';
import { formatOvers, formatRunRate, formatScore } from '../../utils/formatters';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { TeamBadge } from '../common/TeamBadge';
import styles from './FeaturedMatchCard.module.css';

export function FeaturedMatchCard({ match }) {
  const {
    battingTeam,
    bowlingTeam,
    score,
    latestBall,
    format,
    series,
    venue,
    summaryNote,
  } = match;

  return (
    <Card padding="none" className={styles.card}>
      <div className={styles.header}>
        <div className={styles.meta}>
          <span className={styles.liveBadge}>
            <span className={styles.liveDot} aria-hidden="true" />
            LIVE
          </span>
          <span className={styles.series}>
            {format} • {series}
          </span>
        </div>
        <span className={styles.samplePill}>SAMPLE DATA</span>
      </div>

      <div className={styles.body}>
        <div className={styles.matchup}>
          <div className={styles.teamRow}>
            <div className={styles.teamIdentity}>
              <TeamBadge
                name={battingTeam.name}
                shortName={battingTeam.shortName}
                color={battingTeam.color}
                logoUrl={battingTeam.logoUrl}
                size="lg"
              />
              <div>
                <p className={styles.teamName}>{battingTeam.name}</p>
                <p className={styles.teamSub}>Batting (Sample)</p>
              </div>
            </div>
            <div className={styles.scoreRight}>
              <p className={`${styles.scoreMain} tabular-nums`}>
                {formatScore(score.runs, score.wickets)}
              </p>
              <p className={`${styles.overs} tabular-nums`}>
                {formatOvers(score.overs)}
              </p>
            </div>
          </div>

          <div className={styles.divider} aria-hidden="true" />

          <div className={styles.teamRow}>
            <div className={styles.teamIdentity}>
              <TeamBadge
                name={bowlingTeam.name}
                shortName={bowlingTeam.shortName}
                color={bowlingTeam.color}
                logoUrl={bowlingTeam.logoUrl}
                size="lg"
              />
              <div>
                <p className={styles.teamName}>{bowlingTeam.name}</p>
                <p className={styles.teamSub}>Bowling (Sample)</p>
              </div>
            </div>
            <p className={styles.yetToBat}>Yet to bat</p>
          </div>
        </div>

        <div className={styles.statsStrip}>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Run Rate</span>
            <span className={`${styles.statValue} tabular-nums`}>
              {formatRunRate(score.runRate)}
            </span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Latest Ball</span>
            <Badge variant="blue">{latestBall.label}</Badge>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Venue</span>
            <span className={styles.statVenue}>{venue}</span>
          </div>
        </div>

        <p className={styles.note}>{summaryNote}</p>

        <div className={styles.actions}>
          <Button to="/live-match" variant="primary" size="md">
            View Match
            <ArrowRight size={16} aria-hidden="true" />
          </Button>
          <Button to="/scorecard" variant="secondary" size="md">
            View Scorecard
          </Button>
        </div>
      </div>
    </Card>
  );
}
