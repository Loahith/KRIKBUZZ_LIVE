import { useState } from 'react';
import { Calendar, Info, MapPin, Sparkles, X } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { ConnectionStatus } from '../../components/common/ConnectionStatus';
import { PageHeader } from '../../components/common/PageHeader';
import { AudioCommentaryPanel } from '../../components/match-centre/AudioCommentaryPanel';
import { BallTimeline } from '../../components/match-centre/BallTimeline';
import { MatchScoreboard } from '../../components/match-centre/MatchScoreboard';
import { useMatch } from '../../hooks/useMatch';
import styles from './LiveMatch.module.css';

const TABS = [
  { id: 'overview', label: 'Ball-by-Ball' },
  { id: 'info', label: 'Match Info' },
];

export function LiveMatch() {
  const {
    matchState,
    dataSource,
    connectionStatus,
    inningsSummary,
    clearInningsSummary,
  } = useMatch();
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className={styles.page}>
      <PageHeader
        title="Live Match Centre"
        subtitle="Real-time WebSocket stream • Persistent MongoDB demo match"
        badgeText={dataSource === 'api-live' ? 'Live Demo DB' : 'Local Seed'}
        action={<ConnectionStatus status={connectionStatus} />}
      />

      <MatchScoreboard match={matchState} />

      {inningsSummary && (
        <Card padding="md" className={styles.summaryCard}>
          <div className={styles.summaryHeader}>
            <span className={styles.summaryTitle}>
              <Sparkles size={16} aria-hidden="true" />
              {inningsSummary.title}
            </span>
            <button
              type="button"
              onClick={clearInningsSummary}
              className={styles.summaryClose}
              aria-label="Dismiss innings summary"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
          <p className={styles.summaryLead}>{inningsSummary.summary}</p>
          <ul className={styles.summaryList}>
            {(inningsSummary.highlights || []).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </Card>
      )}

      <AudioCommentaryPanel match={matchState} />

      <div className={styles.tabs} role="tablist" aria-label="Match centre views">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className={styles.stack}>
          <BallTimeline balls={matchState.balls} />
        </div>
      )}

      {activeTab === 'info' && (
        <Card padding="lg" className={styles.infoCard}>
          <div className={styles.infoRow}>
            <Info size={16} aria-hidden="true" />
            <span>
              <strong>Series:</strong> {matchState.series} ({matchState.format})
            </span>
          </div>
          <div className={styles.infoRow}>
            <MapPin size={16} aria-hidden="true" />
            <span>
              <strong>Venue:</strong> {matchState.venue}
            </span>
          </div>
          <div className={styles.infoRow}>
            <Calendar size={16} aria-hidden="true" />
            <span>
              <strong>Date:</strong> {matchState.date}
            </span>
          </div>
          <div className={styles.infoRow}>
            <Info size={16} aria-hidden="true" />
            <span>
              <strong>Toss:</strong> {matchState.toss}
            </span>
          </div>
          <div className={styles.infoRow}>
            <Info size={16} aria-hidden="true" />
            <span>
              <strong>Innings Status:</strong>{' '}
              {matchState.inningsStatus === 'completed' ? 'Completed' : 'In Progress'} (Max{' '}
              {matchState.maxOvers} overs)
            </span>
          </div>
        </Card>
      )}
    </div>
  );
}
