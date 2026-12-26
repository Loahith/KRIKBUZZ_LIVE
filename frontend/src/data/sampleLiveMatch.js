/**
 * STAGE 2 SAMPLE LIVE MATCH DATA ONLY.
 * Single source of truth for both the persistent LiveScoreBanner and FeaturedMatchCard.
 * Structured to mirror a future WebSocket / REST live-match payload.
 * Do NOT treat these values as real cricket scores.
 */

export const SAMPLE_LIVE_MATCH = {
  id: 'sample-live-001',
  isSample: true,
  status: 'LIVE',
  format: 'T20 International',
  series: 'Sample Series (Demo)',
  venue: 'Sample Stadium, City',
  battingTeam: {
    name: 'India',
    shortName: 'IND',
    color: '#2457A6',
  },
  bowlingTeam: {
    name: 'Australia',
    shortName: 'AUS',
    color: '#D62828',
  },
  score: {
    runs: 125,
    wickets: 3,
    overs: '14.2',
    runRate: 8.72,
  },
  latestBall: {
    label: 'FOUR',
    type: 'boundary',
  },
  summaryNote: 'Sample design placeholder — real-time WebSocket feeds connect in a later stage.',
};
