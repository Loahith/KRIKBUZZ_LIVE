import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Bell,
  Clock,
  LogOut,
  Mail,
  Palette,
  Settings,
  Shield,
  Target,
  Trophy,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { useSettings } from '../../hooks/useSettings';
import { useTheme } from '../../hooks/useTheme';
import { getStoredToken } from '../../services/authService';
import { getLeaderboard, getMyPredictions } from '../../services/predictionService';
import styles from './Profile.module.css';

const DEMO_MATCH_ID = 'demo';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'F';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Profile() {
  const { user, logout, isAdmin } = useAuth();
  const { settings } = useSettings();
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const [predictions, setPredictions] = useState([]);
  const [leaderboardEntry, setLeaderboardEntry] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token || !user?.id) {
      setLoadingStats(false);
      return;
    }

    let cancelled = false;
    setLoadingStats(true);

    Promise.allSettled([
      getMyPredictions(DEMO_MATCH_ID, token),
      getLeaderboard(DEMO_MATCH_ID),
    ])
      .then(([predResult, boardResult]) => {
        if (cancelled) return;
        if (predResult.status === 'fulfilled') {
          setPredictions(predResult.value?.predictions || []);
        }
        if (boardResult.status === 'fulfilled') {
          const rows = boardResult.value?.leaderboard || [];
          const mine = rows.find((row) => String(row.userId) === String(user.id)) || null;
          setLeaderboardEntry(mine);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingStats(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const stats = useMemo(() => {
    const scored = predictions.filter((p) => p.status === 'SCORED');
    const exact = scored.filter((p) => p.awardedPoints === 10).length;
    const totalPoints =
      leaderboardEntry?.totalPoints ??
      scored.reduce((sum, p) => sum + (p.awardedPoints || 0), 0);
    const totalScored = leaderboardEntry?.totalScored ?? scored.length;
    const correct = leaderboardEntry?.correctPredictions ?? exact;
    const accuracy = totalScored > 0 ? Math.round((correct / totalScored) * 100) : 0;

    return {
      totalPoints,
      rank: leaderboardEntry?.rank ?? null,
      totalSubmitted: predictions.length,
      totalScored,
      accuracy,
    };
  }, [predictions, leaderboardEntry]);

  const enabledAlertsCount = useMemo(
    () => Object.values(settings.notifications || {}).filter(Boolean).length,
    [settings.notifications]
  );

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Profile"
        subtitle="Your Krikbuzz Live account, prediction stats, and preferences"
      />

      {/* Hero Identity Card */}
      <section className={styles.heroCard} aria-label="Account profile">
        <div className={styles.identity}>
          <span className={styles.avatar} aria-hidden="true">
            {getInitials(user?.name)}
          </span>

          <div className={styles.info}>
            <div className={styles.nameRow}>
              <h2 className={styles.name}>{user?.name}</h2>
              <Badge variant={isAdmin ? 'primary' : 'blue'}>
                {(user?.role || 'fan').toUpperCase()}
              </Badge>
              <span className={styles.visibilityPill}>
                {settings.privacy.profileVisibility === 'private' ? 'Private' : 'Public'}
              </span>
            </div>
            <p className={styles.email}>
              <Mail size={14} aria-hidden="true" />
              {settings.privacy.showProfileInfo ? user?.email : 'Email hidden by privacy setting'}
            </p>
          </div>
        </div>

        <div className={styles.heroActions}>
          <Link to="/settings" className={styles.heroLinkBtn}>
            <Settings size={15} aria-hidden="true" />
            Edit Settings
          </Link>
          <Button variant="secondary" size="sm" onClick={handleLogout}>
            <LogOut size={15} aria-hidden="true" />
            Log Out
          </Button>
        </div>
      </section>

      {/* Real Prediction Stats */}
      <div className={styles.statsGrid}>
        <Card padding="md" className={styles.statCard}>
          <span className={styles.statIcon} aria-hidden="true">
            <Award size={19} />
          </span>
          <span className={styles.statLabel}>Total Points</span>
          <strong className={`${styles.statValue} tabular-nums`}>
            {loadingStats ? '—' : stats.totalPoints}
          </strong>
        </Card>

        <Card padding="md" className={styles.statCard}>
          <span className={styles.statIcon} aria-hidden="true">
            <Trophy size={19} />
          </span>
          <span className={styles.statLabel}>Leaderboard Rank</span>
          <strong className={`${styles.statValue} tabular-nums`}>
            {loadingStats ? '—' : stats.rank ? `#${stats.rank}` : 'Unranked'}
          </strong>
        </Card>

        <Card padding="md" className={styles.statCard}>
          <span className={styles.statIcon} aria-hidden="true">
            <Target size={19} />
          </span>
          <span className={styles.statLabel}>Predictions</span>
          <strong className={`${styles.statValue} tabular-nums`}>
            {loadingStats ? '—' : stats.totalSubmitted}
          </strong>
        </Card>

        <Card padding="md" className={styles.statCard}>
          <span className={styles.statIcon} aria-hidden="true">
            <Activity size={19} />
          </span>
          <span className={styles.statLabel}>Exact Accuracy</span>
          <strong className={`${styles.statValue} tabular-nums`}>
            {loadingStats ? '—' : `${stats.accuracy}%`}
          </strong>
        </Card>
      </div>

      {/* Main Two-Column Grid */}
      <div className={styles.mainGrid}>
        {/* Recent Prediction Activity */}
        <Card padding="lg" className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleWrap}>
              <Target size={18} color="var(--color-primary)" aria-hidden="true" />
              <h3 className={styles.sectionTitle}>Recent Prediction Activity</h3>
            </div>
            <Link to="/predictions" className={styles.inlineLink}>
              Open Predictions
            </Link>
          </div>

          {!settings.privacy.showActivity ? (
            <p className={styles.emptyText}>
              Prediction activity is hidden by your privacy settings.
            </p>
          ) : loadingStats ? (
            <p className={styles.emptyText}>Loading your predictions…</p>
          ) : predictions.length === 0 ? (
            <div className={styles.emptyState}>
              <p className={styles.emptyText}>
                You haven&apos;t made any over predictions yet.
              </p>
              <Link to="/predictions" className={styles.ctaLink}>
                Predict the Next Over
              </Link>
            </div>
          ) : (
            <ul className={styles.activityList}>
              {predictions.slice(0, 6).map((pred) => (
                <li key={pred.id} className={styles.activityItem}>
                  <div className={styles.activityLeft}>
                    <strong className={styles.activityTitle}>
                      Innings {pred.innings} • Over {pred.overNumber}
                    </strong>
                    <span className={styles.activitySub}>
                      Picked <strong>{pred.selectedBucket}</strong> runs
                      {pred.status === 'SCORED' && pred.actualRuns !== null
                        ? ` • Actual: ${pred.actualRuns}`
                        : ''}
                    </span>
                  </div>
                  <div className={styles.activityRight}>
                    {pred.status === 'SCORED' ? (
                      <span
                        className={`${styles.pointsBadge} ${
                          pred.awardedPoints === 10
                            ? styles.pointsExact
                            : pred.awardedPoints === 3
                              ? styles.pointsAdj
                              : styles.pointsZero
                        }`}
                      >
                        +{pred.awardedPoints} pts
                      </span>
                    ) : (
                      <span className={styles.statusChip}>{pred.status}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Preferences Snapshot */}
        <Card padding="lg" className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleWrap}>
              <Settings size={18} color="var(--color-primary)" aria-hidden="true" />
              <h3 className={styles.sectionTitle}>Your Preferences</h3>
            </div>
            <Link to="/settings" className={styles.inlineLink}>
              Manage
            </Link>
          </div>

          <div className={styles.prefList}>
            <div className={styles.prefRow}>
              <span className={styles.prefLabel}>
                <Palette size={15} aria-hidden="true" /> Theme
              </span>
              <strong className={styles.prefVal}>
                {isDark ? 'Dark Mode' : 'Light Mode'}
              </strong>
            </div>
            <div className={styles.prefRow}>
              <span className={styles.prefLabel}>
                <Bell size={15} aria-hidden="true" /> Alerts Enabled
              </span>
              <strong className={styles.prefVal}>
                {enabledAlertsCount} / 7
              </strong>
            </div>
            <div className={styles.prefRow}>
              <span className={styles.prefLabel}>
                <Shield size={15} aria-hidden="true" /> Leaderboard
              </span>
              <strong className={styles.prefVal}>
                {settings.privacy.showOnLeaderboard ? 'Visible' : 'Hidden'}
              </strong>
            </div>
            <div className={styles.prefRow}>
              <span className={styles.prefLabel}>
                <Clock size={15} aria-hidden="true" /> Time Format
              </span>
              <strong className={styles.prefVal}>
                {settings.timezone.timeFormat === '24h' ? '24-hour' : '12-hour'}
              </strong>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
