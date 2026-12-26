import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, Target, Trophy } from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConnectionStatus } from '../../components/common/ConnectionStatus';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { useMatch } from '../../hooks/useMatch';
import {
  getMyPredictions,
  getPredictionAggregates,
  getPredictionStatus,
  submitPrediction,
} from '../../services/predictionService';
import { formatRate } from '../../services/scoringEngine/index.js';
import styles from './Predictions.module.css';

const BUCKET_CARDS = [
  { id: '0-5', title: '0–5 RUNS', hint: 'Tight defensive over' },
  { id: '6-10', title: '6–10 RUNS', hint: 'Balanced scoring over' },
  { id: '11+', title: '11+ RUNS', hint: 'Big hitting over' },
];

function getOutcomeBadge(points) {
  if (points === 10) return { label: 'EXACT • +10 pts', variant: 'primary' };
  if (points === 3) return { label: 'ADJACENT • +3 pts', variant: 'blue' };
  return { label: 'MISSED • 0 pts', variant: 'neutral' };
}

export function Predictions() {
  const { token } = useAuth();
  const {
    matchState,
    connectionStatus,
    predictionVersion,
    lastPredictionEvent,
  } = useMatch();

  const matchId = matchState.id || 'demo';

  const [statusData, setStatusData] = useState(null);
  const [aggregates, setAggregates] = useState({ total: 0, counts: { '0-5': 0, '6-10': 0, '11+': 0 } });
  const [history, setHistory] = useState([]);
  const [selectedBucket, setSelectedBucket] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadPredictionState = useCallback(async () => {
    if (!token) return;
    try {
      const [statusRes, historyRes] = await Promise.all([
        getPredictionStatus(matchId, token),
        getMyPredictions(matchId, token),
      ]);
      setStatusData(statusRes);
      setHistory(historyRes?.predictions || []);

      if (statusRes?.userPrediction) {
        setSelectedBucket(statusRes.userPrediction.selectedBucket);
      }

      if (statusRes?.nextPredictionOver) {
        const aggRes = await getPredictionAggregates(
          matchId,
          statusRes.currentInnings,
          statusRes.nextPredictionOver
        );
        setAggregates({ total: aggRes.total || 0, counts: aggRes.counts || { '0-5': 0, '6-10': 0, '11+': 0 } });
      }
    } catch (err) {
      setError(err.message || 'Could not load prediction status.');
    } finally {
      setLoading(false);
    }
  }, [matchId, token]);

  useEffect(() => {
    loadPredictionState();
  }, [loadPredictionState, predictionVersion]);

  const savedPrediction = statusData?.userPrediction || null;
  const canSubmit = Boolean(statusData?.canPredict && !savedPrediction && !submitting);

  async function handleConfirmSubmit() {
    if (!selectedBucket || !statusData?.nextPredictionOver) return;
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await submitPrediction({
        matchId,
        innings: statusData.currentInnings,
        over: statusData.nextPredictionOver,
        bucket: selectedBucket,
        token,
      });
      setStatusData((prev) => ({
        ...prev,
        userPrediction: res.prediction,
      }));
      setSuccessMsg(
        `Prediction saved for Innings ${res.prediction.innings}, Over ${res.prediction.overNumber}: ${res.prediction.selectedBucket} runs.`
      );
      setConfirming(false);
      await loadPredictionState();
    } catch (err) {
      setError(err.message || 'Failed to submit prediction.');
      setConfirming(false);
    } finally {
      setSubmitting(false);
    }
  }

  const latestScored = statusData?.latestScoredPrediction || null;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Predict the Next Over"
        subtitle="Make your call. Earn points. Climb the leaderboard."
        action={<ConnectionStatus status={connectionStatus} />}
      />

      {/* A. Live Match Summary */}
      <section className={styles.summaryBar} aria-label="Match summary">
        <div className={styles.summaryMain}>
          <span className={styles.teams}>
            {matchState.battingTeam.name} vs {matchState.bowlingTeam.name}
          </span>
          <span className={`${styles.score} tabular-nums`}>
            {matchState.score.runs}/{matchState.score.wickets}
          </span>
        </div>
        <div className={styles.summaryMeta}>
          <span className="tabular-nums">
            Overs: <strong>{matchState.score.overs}</strong>
          </span>
          <span>
            Innings: <strong>{matchState.innings}</strong>
          </span>
          <span className="tabular-nums">
            RR: <strong>{formatRate(matchState.score.runRate)}</strong>
          </span>
        </div>
      </section>

      {/* B & C. Prediction Selection Card */}
      <Card padding="lg" className={styles.mainCard}>
        <div className={styles.cardTop}>
          <div>
            <div className={styles.badges}>
              <Badge variant={statusData?.canPredict ? 'primary' : 'neutral'}>
                {statusData?.canPredict
                  ? `Innings ${statusData.currentInnings} • Over ${statusData.nextPredictionOver}`
                  : 'Waiting for next over'}
              </Badge>
              <Badge variant={savedPrediction?.status === 'LOCKED' || !statusData?.canPredict ? 'neutral' : 'blue'}>
                {savedPrediction
                  ? savedPrediction.status
                  : statusData?.canPredict
                    ? 'OPEN'
                    : 'LOCKED'}
              </Badge>
            </div>
            <p className={styles.statusReason}>
              {loading
                ? 'Loading live prediction window...'
                : statusData?.statusReason || 'Live prediction status unavailable.'}
            </p>
          </div>
          <Target size={26} color="var(--color-primary)" aria-hidden="true" />
        </div>

        {lastPredictionEvent && (
          <div className={styles.eventBanner} role="status">
            {lastPredictionEvent.type === 'prediction_locked' &&
              `Over ${lastPredictionEvent.overNumber} is now LOCKED.`}
            {lastPredictionEvent.type === 'prediction_scored' &&
              `Over ${lastPredictionEvent.overNumber} scored: ${lastPredictionEvent.actualRuns} runs (${lastPredictionEvent.actualBucket}).`}
            {lastPredictionEvent.type === 'prediction_open' &&
              `Over ${lastPredictionEvent.overNumber} is now OPEN for predictions!`}
          </div>
        )}

        {error && (
          <div className={styles.errorAlert} role="alert">
            {error}
          </div>
        )}

        {successMsg && (
          <div className={styles.successAlert} role="status">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className={styles.bucketGrid}>
          {BUCKET_CARDS.map((card) => {
            const isSelected = savedPrediction
              ? savedPrediction.selectedBucket === card.id
              : selectedBucket === card.id;
            const count = aggregates.counts[card.id] || 0;
            const pct = aggregates.total > 0 ? Math.round((count / aggregates.total) * 100) : 0;

            return (
              <button
                key={card.id}
                type="button"
                disabled={!canSubmit}
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedBucket(card.id);
                  setConfirming(false);
                  setError('');
                }}
                className={`${styles.bucketCard} ${isSelected ? styles.bucketSelected : ''}`}
              >
                <span className={styles.bucketTitle}>{card.title}</span>
                <span className={styles.bucketHint}>{card.hint}</span>
                <span className={styles.bucketMeta}>
                  {aggregates.total > 0 ? `${pct}% picked` : 'No picks yet'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Submission / Locked state */}
        {savedPrediction ? (
          <div className={styles.savedNote}>
            <Lock size={15} aria-hidden="true" />
            <span>
              Your locked choice for Over {savedPrediction.overNumber}:{' '}
              <strong>{savedPrediction.selectedBucket} RUNS</strong> ({savedPrediction.status}).
              Predictions cannot be edited after submission.
            </span>
          </div>
        ) : confirming ? (
          <div className={styles.confirmBox}>
            <p className={styles.confirmText}>
              Confirm <strong>{selectedBucket} RUNS</strong> for Innings{' '}
              {statusData?.currentInnings}, Over {statusData?.nextPredictionOver}?
              You cannot change it after submitting.
            </p>
            <div className={styles.confirmActions}>
              <Button variant="primary" size="sm" disabled={submitting} onClick={handleConfirmSubmit}>
                {submitting ? 'Submitting...' : 'Confirm Prediction'}
              </Button>
              <Button variant="secondary" size="sm" disabled={submitting} onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className={styles.submitRow}>
            <Button
              variant="primary"
              size="md"
              disabled={!canSubmit || !selectedBucket}
              onClick={() => setConfirming(true)}
            >
              Submit Prediction
            </Button>
            <Button to="/leaderboard" variant="secondary" size="md">
              <Trophy size={15} aria-hidden="true" />
              View Leaderboard
            </Button>
          </div>
        )}
      </Card>

      {/* D. Latest Scored Result */}
      {latestScored && (
        <Card padding="lg" className={styles.resultCard}>
          <div className={styles.resultHeader}>
            <h2 className={styles.sectionTitle}>Latest Scored Result</h2>
            <Badge variant={getOutcomeBadge(latestScored.awardedPoints).variant}>
              {getOutcomeBadge(latestScored.awardedPoints).label}
            </Badge>
          </div>
          <div className={styles.resultGrid}>
            <div>
              <p className={styles.resultLabel}>Over</p>
              <p className={styles.resultValue}>
                Inn {latestScored.innings}, Over {latestScored.overNumber}
              </p>
            </div>
            <div>
              <p className={styles.resultLabel}>Your Pick</p>
              <p className={styles.resultValue}>{latestScored.selectedBucket} runs</p>
            </div>
            <div>
              <p className={styles.resultLabel}>Actual Runs</p>
              <p className={`${styles.resultValue} tabular-nums`}>
                {latestScored.actualRuns} ({latestScored.actualBucket})
              </p>
            </div>
            <div>
              <p className={styles.resultLabel}>Points Earned</p>
              <p className={`${styles.resultValue} tabular-nums`}>
                +{latestScored.awardedPoints}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Recent History */}
      {history.length > 0 && (
        <Card padding="lg" className={styles.historyCard}>
          <h2 className={styles.sectionTitle}>Your Recent Predictions</h2>
          <div className={styles.historyList}>
            {history.slice(0, 6).map((item) => (
              <div key={item.id} className={styles.historyRow}>
                <span>
                  Inn {item.innings}, Over {item.overNumber} —{' '}
                  <strong>{item.selectedBucket}</strong>
                </span>
                <span className={styles.historyRight}>
                  {item.status === 'SCORED' ? (
                    <Badge variant={getOutcomeBadge(item.awardedPoints).variant}>
                      {item.actualRuns} runs • +{item.awardedPoints}
                    </Badge>
                  ) : (
                    <Badge variant="neutral">{item.status}</Badge>
                  )}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* E. Rules Section */}
      <Card padding="lg" className={styles.rulesCard}>
        <div className={styles.rulesHeader}>
          <ShieldCheck size={18} color="var(--color-primary)" aria-hidden="true" />
          <h2 className={styles.sectionTitle}>Prediction Rules</h2>
        </div>
        <ul className={styles.rulesList}>
          <li>Choose one range before the over begins: <strong>0–5</strong>, <strong>6–10</strong>, or <strong>11+ runs</strong>.</li>
          <li>Predictions lock automatically on the <strong>first delivery</strong> of the over (including wides and no-balls).</li>
          <li>Scoring uses actual persisted runs including all extras across <strong>6 legal deliveries</strong>:</li>
          <li><strong>Exact bucket:</strong> 10 points &bull; <strong>Adjacent bucket:</strong> 3 points &bull; <strong>Non-adjacent:</strong> 0 points.</li>
          <li>Free entertainment points only — no betting, payments, prizes, or monetary value.</li>
        </ul>
      </Card>
    </div>
  );
}
