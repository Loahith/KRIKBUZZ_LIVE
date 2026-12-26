import { getStoredToken } from './authService';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export const AVAILABLE_TEAMS = [
  { code: 'IND', name: 'India', color: '#2457A6' },
  { code: 'AUS', name: 'Australia', color: '#D62828' },
  { code: 'ENG', name: 'England', color: '#1F3F7A' },
  { code: 'SA', name: 'South Africa', color: '#1F7A4D' },
  { code: 'NZ', name: 'New Zealand', color: '#151515' },
  { code: 'PAK', name: 'Pakistan', color: '#1B6E3A' },
  { code: 'WI', name: 'West Indies', color: '#7A1F2B' },
  { code: 'SL', name: 'Sri Lanka', color: '#1E3A8A' },
];

export const TIMEZONE_OPTIONS = [
  'Asia/Kolkata',
  'UTC',
  'Asia/Dubai',
  'Europe/London',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Pacific/Auckland',
  'Africa/Johannesburg',
  'America/New_York',
  'America/Los_Angeles',
  'Asia/Karachi',
  'Asia/Colombo',
];

export function detectUserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  } catch {
    return 'Asia/Kolkata';
  }
}

export function createDefaultSettings() {
  return {
    theme: 'light',
    notifications: {
      wicketAlerts: true,
      fourAlerts: false,
      sixAlerts: true,
      matchStartAlerts: true,
      matchResultAlerts: true,
      importantUpdates: true,
      predictionReminders: true,
    },
    dataSaver: {
      enabled: false,
      reduceBackgroundRefreshes: false,
      optimizeImages: false,
      disableAutoMedia: false,
    },
    privacy: {
      profileVisibility: 'public',
      showProfileInfo: true,
      showOnLeaderboard: true,
      showActivity: true,
    },
    preferredTeams: ['IND'],
    timezone: {
      autoDetect: true,
      zone: detectUserTimeZone(),
      timeFormat: '12h',
    },
    accessibility: {
      reducedMotion: false,
      highContrast: false,
      largeText: false,
    },
  };
}

export function formatTimeWithSettings(dateInput, timezoneSettings) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  const zone = timezoneSettings?.autoDetect
    ? detectUserTimeZone()
    : timezoneSettings?.zone || detectUserTimeZone();
  const hour12 = (timezoneSettings?.timeFormat || '12h') === '12h';

  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: zone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12,
    }).format(date);
  } catch {
    return date.toLocaleTimeString();
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const token = getStoredToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.message || `Settings request failed (${res.status}).`);
    err.status = res.status;
    throw err;
  }

  return data;
}

export function getSettingsRequest() {
  return request('/api/settings', { method: 'GET' });
}

export function updateSettingsRequest(patch) {
  return request('/api/settings', { method: 'PUT', body: patch });
}
