import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConnectionStatus } from '../../components/common/ConnectionStatus';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { useMatch } from '../../hooks/useMatch';
import { getLeaderboard } from '../../services/predictionService';
import styles from './Leaderboard.module.css';

function getRankClass(rank) {
  if (rank === 1) return styles.rankGold;
  if (rank === 2) return styles.rankSilver;
  if (rank === 3) return styles.rankBronze;
  return '';
}

export function Leaderboard() {
  const { user } = useAuth();
  const { matchState, connectionStatus, leaderboardVersion } = useMatch();
  const matchId = matchState.id || 'demo';

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaderboard = useCallback(async () => {
    setError('');
    try {
      const data = await getLeaderboard(matchId);
      setEntries(data?.leaderboard || []);
    } catch (err) {
      setError(err.message || 'Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard, leaderboardVersion]);

  const currentUserEntry = entries.find((e) => e.userId === user?.id);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Live Leaderboard"
        subtitle="Free entertainment points ranked by over-run prediction accuracy"
        action={
          <div className={styles.headerActions}>
            <ConnectionStatus status={connectionStatus} />
            <Button variant="secondary" size="sm" onClick={loadLeaderboard}>
              <RefreshCw size={14} aria-hidden="true" />
              Refresh
            </Button>
          </div>
        }
      />

      {currentUserEntry && (
        <Card padding="md" className={styles.myRankCard}>
          <span className={styles.myRankLabel}>Your Position</span>
          <div className={styles.myRankStats}>
            <span className={styles.myRankValue}>#{currentUserEntry.rank}</span>
            <span>
              <strong>{currentUserEntry.totalPoints}</strong> pts
            </span>
            <span>
              {currentUserEntry.correctPredictions}/{currentUserEntry.totalScored} exact
            </span>
          </div>
        </Card>
      )}

      {error && (
        <div className={styles.errorAlert} role="alert">
          {error}
        </div>
      )}

      <Card padding="none" className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.headerTitle}>
            <Trophy size={16} aria-hidden="true" />
            Rankings — {matchState.battingTeam.shortName} vs {matchState.bowlingTeam.shortName}
          </span>
          <span className={styles.count}>{entries.length} ranked</span>
        </div>

        {loading ? (
          <div className={styles.emptyState}>Loading leaderboard...</div>
        ) : entries.length === 0 ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyTitle}>No scored predictions yet</p>
            <p className={styles.emptyDesc}>
              Make a prediction on the next over and wait for 6 legal deliveries
              to complete — rankings update automatically.
            </p>
            <Button to="/predictions" variant="primary" size="sm">
              Predict Next Over
            </Button>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th className={styles.num}>Points</th>
                  <th className={styles.num}>Exact</th>
                  <th className={styles.num}>Scored</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const isMe = entry.userId === user?.id;
                  return (
                    <tr
                      key={entry.userId}
                      className={`${getRankClass(entry.rank)} ${isMe ? styles.meRow : ''}`}
                    >
                      <td className={`${styles.rankCell} tabular-nums`}>
                        #{entry.rank}
                      </td>
                      <td>
                        <div className={styles.playerCell}>
                          <span className={styles.playerName}>{entry.name}</span>
                          {isMe && <Badge variant="primary">You</Badge>}
                        </div>
                      </td>
                      <td className={`${styles.num} ${styles.points} tabular-nums`}>
                        {entry.totalPoints}
                      </td>
                      <td className={`${styles.num} tabular-nums`}>
                        {entry.correctPredictions}
                      </td>
                      <td className={`${styles.num} tabular-nums`}>
                        {entry.totalScored}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
