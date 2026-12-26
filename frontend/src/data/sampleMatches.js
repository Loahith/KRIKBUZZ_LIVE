/**
 * STAGE 2 SAMPLE MATCHES DATA ONLY.
 * Static upcoming fixtures and recently completed results for UI presentation.
 * Separated from UI components so real API data can replace this module cleanly.
 */

export const SAMPLE_UPCOMING_MATCHES = [
  {
    id: 'sample-up-001',
    isSample: true,
    status: 'UPCOMING',
    format: 'T20',
    series: 'Sample T20 Cup',
    teamA: { name: 'England', shortName: 'ENG', color: '#2457A6' },
    teamB: { name: 'South Africa', shortName: 'SA', color: '#333333' },
    date: 'Tomorrow',
    time: '7:30 PM IST',
    venue: 'Sample Ground A',
  },
  {
    id: 'sample-up-002',
    isSample: true,
    status: 'UPCOMING',
    format: 'ODI',
    series: 'Sample ODI Series',
    teamA: { name: 'New Zealand', shortName: 'NZ', color: '#151515' },
    teamB: { name: 'Pakistan', shortName: 'PAK', color: '#2457A6' },
    date: '25 Dec 2026',
    time: '2:00 PM IST',
    venue: 'Sample Ground B',
  },
  {
    id: 'sample-up-003',
    isSample: true,
    status: 'UPCOMING',
    format: 'Test',
    series: 'Sample Test Championship',
    teamA: { name: 'India', shortName: 'IND', color: '#2457A6' },
    teamB: { name: 'England', shortName: 'ENG', color: '#D62828' },
    date: '28 Dec 2026',
    time: '9:30 AM IST',
    venue: 'Sample Ground C',
  },
];

export const SAMPLE_RECENT_MATCHES = [
  {
    id: 'sample-rec-001',
    isSample: true,
    status: 'COMPLETED',
    format: 'T20',
    series: 'Sample Bilateral Series',
    teamA: {
      name: 'India',
      shortName: 'IND',
      color: '#2457A6',
      score: '188/5 (20.0)',
    },
    teamB: {
      name: 'West Indies',
      shortName: 'WI',
      color: '#D62828',
      score: '171/8 (20.0)',
    },
    resultText: 'India won by 17 runs (Sample Result)',
  },
  {
    id: 'sample-rec-002',
    isSample: true,
    status: 'COMPLETED',
    format: 'ODI',
    series: 'Sample Challenge Trophy',
    teamA: {
      name: 'Australia',
      shortName: 'AUS',
      color: '#D62828',
      score: '274/6 (50.0)',
    },
    teamB: {
      name: 'Sri Lanka',
      shortName: 'SL',
      color: '#2457A6',
      score: '240/9 (50.0)',
    },
    resultText: 'Australia won by 34 runs (Sample Result)',
  },
  {
    id: 'sample-rec-003',
    isSample: true,
    status: 'COMPLETED',
    format: 'T20',
    series: 'Sample Night League',
    teamA: {
      name: 'South Africa',
      shortName: 'SA',
      color: '#333333',
      score: '164/7 (20.0)',
    },
    teamB: {
      name: 'New Zealand',
      shortName: 'NZ',
      color: '#151515',
      score: '167/4 (18.4)',
    },
    resultText: 'New Zealand won by 6 wickets (Sample Result)',
  },
];
