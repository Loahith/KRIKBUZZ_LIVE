import { Link } from 'react-router-dom';
import { formatOvers, formatRunRate, formatScore } from '../../utils/formatters';
import { TeamBadge } from '../common/TeamBadge';
import styles from './LiveScoreBanner.module.css';

/**
 * Persistent live score banner mounted once inside AppLayout so it stays
 * visible and mounted across every route without duplication.
 *
 * Accepts a structured `match` prop matching the future WebSocket / REST
 * payload shape. Stage 2 uses SAMPLE DATA strictly from src/data/sampleLiveMatch.js.
 */
export function LiveScoreBanner({ match }) {
  if (!match) {
    return null;
  }

  const {
    battingTeam,
    bowlingTeam,
    innings,
    firstInningsSummary,
    score,
    latestBall,
    status,
    isSample,
    format,
  } = match;

  const hasFirstInningsScore =
    innings === 2 &&
    firstInningsSummary &&
    Number.isFinite(firstInningsSummary.runs) &&
    firstInningsSummary.runs >= 0 &&
    Boolean(firstInningsSummary.overs && firstInningsSummary.overs !== '0.0');

  return (
    <section
      className={styles.bannerWrap}
      data-tour="live-banner"
      aria-label={isSample ? 'Sample live match score banner' : 'Live match score banner'}
    >
      <div className={styles.banner}>
        <div className={styles.inner}>
          {/* Status & Match Meta */}
          <div className={styles.statusColumn}>
            <span className={styles.livePill}>
              <span className={styles.liveDot} aria-hidden="true" />
              {status}
            </span>
            {isSample && <span className={styles.sampleTag}>SAMPLE DATA</span>}
            {format && <span className={styles.formatTag}>{format}</span>}
          </div>

          {/* Teams & Score */}
          <Link to="/live-match" className={styles.scoreArea}>
            <div className={styles.teamGroup}>
              <TeamBadge
                name={battingTeam.name}
                shortName={battingTeam.shortName}
                color={battingTeam.color}
                logoUrl={battingTeam.logoUrl}
                size="sm"
              />
              <span className={styles.teamNameFull}>{battingTeam.name}</span>
              <span className={styles.teamNameShort}>{battingTeam.shortName}</span>
            </div>

            <div className={styles.scoreCluster}>
              <span className={`${styles.scoreValue} tabular-nums`}>
                {formatScore(score.runs, score.wickets)}
              </span>
              <span className={`${styles.oversText} tabular-nums`}>
                {formatOvers(score.overs)}
              </span>
            </div>

            <span className={styles.versus} aria-hidden="true">
              vs
            </span>

            <div className={styles.teamGroup}>
              <TeamBadge
                name={bowlingTeam.name}
                shortName={bowlingTeam.shortName}
                color={bowlingTeam.color}
                logoUrl={bowlingTeam.logoUrl}
                size="sm"
              />
              <span className={styles.teamNameFull}>{bowlingTeam.name}</span>
              <span className={styles.teamNameShort}>{bowlingTeam.shortName}</span>
            </div>

            {hasFirstInningsScore && (
              <div className={styles.firstInnCluster}>
                <span className={`${styles.firstInnScore} tabular-nums`}>
                  {formatScore(
                    firstInningsSummary.runs,
                    firstInningsSummary.wickets
                  )}
                </span>
                <span className={`${styles.oversText} tabular-nums`}>
                  {formatOvers(firstInningsSummary.overs)}
                </span>
              </div>
            )}
          </Link>

          {/* Run Rate & Latest Ball */}
          <div className={styles.statsColumn}>
            <div className={styles.runRateBox}>
              <span className={styles.statLabel}>Run Rate</span>
              <span className={`${styles.statValue} tabular-nums`}>
                {formatRunRate(score.runRate)}
              </span>
            </div>

            <span className={styles.statsDivider} aria-hidden="true" />

            <div className={styles.latestBallBox}>
              <span className={styles.statLabel}>Latest Ball</span>
              <span className={styles.ballEvent}>{latestBall.label}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
