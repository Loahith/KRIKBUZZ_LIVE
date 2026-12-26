import { formatRate } from '../../services/scoringEngine/index.js';
import { TeamBadge } from '../common/TeamBadge';
import styles from './MatchScoreboard.module.css';

export function MatchScoreboard({ match }) {
  const {
    battingTeam,
    bowlingTeam,
    innings,
    maxOvers,
    target,
    score,
    extras,
    format,
    series,
    striker,
    nonStriker,
    currentBowler,
    batters,
    bowlers,
    inningsStatus,
    inningsResult,
    latestBall,
    status,
  } = match;

  const strikerStats = batters[striker];
  const nonStrikerStats = batters[nonStriker];
  const bowlerStats = bowlers[currentBowler];

  const isChase = innings === 2 && Number.isFinite(target) && target > 0;
  const maxBalls = (maxOvers || 20) * 6;
  const ballsLeft = isChase ? Math.max(0, maxBalls - (score.legalBalls ?? 0)) : 0;
  const runsNeeded = isChase ? Math.max(0, target - (score.runs ?? 0)) : 0;
  const requiredRate =
    isChase && ballsLeft > 0 && runsNeeded > 0
      ? (runsNeeded * 6) / ballsLeft
      : 0;

  return (
    <section className={styles.board} aria-label="Live scoreboard">
      <div className={styles.topBar}>
        <div className={styles.meta}>
          <span className={styles.livePill}>
            <span className={styles.dot} aria-hidden="true" />
            {inningsStatus === 'completed' ? 'COMPLETED' : status}
          </span>
          {inningsStatus !== 'completed' && (score.legalBalls ?? 0) < 36 && (
            <span className={styles.powerplayPill}>POWERPLAY (1–6)</span>
          )}
          <span className={styles.series}>
            {format} • {series}
          </span>
        </div>

        <span className={styles.sampleBadge}>SAMPLE MATCH</span>
      </div>

      <div className={styles.mainRow}>
        <div className={styles.teams}>
          <div className={styles.teamLine}>
            <TeamBadge
              name={battingTeam.name}
              shortName={battingTeam.shortName}
              color={battingTeam.color}
              size="lg"
            />
            <div>
              <p className={styles.teamName}>{battingTeam.name}</p>
              <p className={styles.teamRole}>Batting</p>
            </div>
          </div>

          <span className={styles.vs} aria-hidden="true">vs</span>

          <div className={styles.teamLine}>
            <TeamBadge
              name={bowlingTeam.name}
              shortName={bowlingTeam.shortName}
              color={bowlingTeam.color}
              size="lg"
            />
            <div>
              <p className={styles.teamName}>{bowlingTeam.name}</p>
              <p className={styles.teamRole}>Bowling</p>
            </div>
          </div>
        </div>

        <div className={styles.scoreBlock}>
          <p className={`${styles.scoreMain} tabular-nums`}>
            {score.runs}/{score.wickets}
          </p>
          <p className={`${styles.overs} tabular-nums`}>
            Overs: <strong>{score.overs}</strong>
          </p>
        </div>

        <div className={styles.metrics}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Run Rate</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {formatRate(score.runRate)}
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Extras</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {extras.total}
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Last Ball</span>
            <span className={styles.lastBallChip}>{latestBall?.label || 'DOT'}</span>
          </div>
        </div>
      </div>

      {isChase && inningsStatus !== 'completed' && (
        <div className={styles.chaseBar} role="status" aria-live="polite">
          <span className={styles.chaseText}>
            <strong>{battingTeam.name}</strong> need{' '}
            <strong className="tabular-nums">{runsNeeded}</strong> run
            {runsNeeded === 1 ? '' : 's'} from{' '}
            <strong className="tabular-nums">{ballsLeft}</strong> ball
            {ballsLeft === 1 ? '' : 's'}
          </span>
          <div className={styles.chaseMeta}>
            <span className="tabular-nums">
              Target: <strong>{target}</strong>
            </span>
            <span className="tabular-nums">
              RRR: <strong>{formatRate(requiredRate)}</strong>
            </span>
          </div>
        </div>
      )}

      {inningsResult && (
        <p className={styles.resultBanner}>{inningsResult}</p>
      )}

      {/* Current Crease Strip */}
      <div className={styles.creaseGrid}>
        <div className={styles.creaseCard}>
          <span className={styles.creaseTag}>Striker *</span>
          <p className={styles.creaseName}>{strikerStats?.name}</p>
          <p className={`${styles.creaseStat} tabular-nums`}>
            <strong>{strikerStats?.runs ?? 0}</strong> ({strikerStats?.balls ?? 0}) • SR{' '}
            {formatRate(strikerStats?.strikeRate ?? 0)}
          </p>
        </div>

        <div className={styles.creaseCard}>
          <span className={styles.creaseTag}>Non-striker</span>
          <p className={styles.creaseName}>{nonStrikerStats?.name}</p>
          <p className={`${styles.creaseStat} tabular-nums`}>
            <strong>{nonStrikerStats?.runs ?? 0}</strong> ({nonStrikerStats?.balls ?? 0}) • SR{' '}
            {formatRate(nonStrikerStats?.strikeRate ?? 0)}
          </p>
        </div>

        <div className={styles.creaseCard}>
          <span className={styles.creaseTag}>Current Bowler</span>
          <p className={styles.creaseName}>{bowlerStats?.name}</p>
          <p className={`${styles.creaseStat} tabular-nums`}>
            <strong>
              {bowlerStats?.wickets ?? 0}/{bowlerStats?.runsConceded ?? 0}
            </strong>{' '}
            ({bowlerStats?.overs ?? '0.0'}) • Econ{' '}
            {formatRate(bowlerStats?.economy ?? 0)}
          </p>
        </div>
      </div>
    </section>
  );
}
