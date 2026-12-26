import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useMatch } from '../hooks/useMatch';
import { useTheme } from '../hooks/useTheme';
import {
  createDefaultSettings,
  detectUserTimeZone,
  getSettingsRequest,
  updateSettingsRequest,
} from '../services/settingsService';
import { SettingsContext } from './settingsContextObject';

function mergeSettings(base, incoming) {
  if (!incoming || typeof incoming !== 'object') return base;
  return {
    ...base,
    theme: incoming.theme || base.theme,
    notifications: { ...base.notifications, ...(incoming.notifications || {}) },
    dataSaver: { ...base.dataSaver, ...(incoming.dataSaver || {}) },
    privacy: { ...base.privacy, ...(incoming.privacy || {}) },
    preferredTeams: Array.isArray(incoming.preferredTeams)
      ? incoming.preferredTeams
      : base.preferredTeams,
    timezone: { ...base.timezone, ...(incoming.timezone || {}) },
    accessibility: { ...base.accessibility, ...(incoming.accessibility || {}) },
  };
}

function getBrowserNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export function SettingsProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const { setTheme } = useTheme();
  const { matchState } = useMatch();

  const [settings, setSettings] = useState(createDefaultSettings);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [notificationPermission, setNotificationPermission] = useState(
    getBrowserNotificationPermission
  );

  const lastNotifiedSeqRef = useRef(0);
  const noticeTimerRef = useRef(null);

  const flashSaved = useCallback((message = 'Settings saved to your account.') => {
    setSavedNotice(message);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setSavedNotice(''), 2800);
  }, []);

  // Load MongoDB-persisted settings whenever the user signs in.
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setSettings(createDefaultSettings());
      setError('');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    getSettingsRequest()
      .then((data) => {
        if (cancelled) return;
        const merged = mergeSettings(createDefaultSettings(), data?.settings);
        setSettings(merged);
        if (merged.theme === 'light' || merged.theme === 'dark') {
          setTheme(merged.theme);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Unable to load settings.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user, setTheme]);

  // Apply real Accessibility & Data Saver attributes globally on <html>.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute(
      'data-reduced-motion',
      String(Boolean(settings.accessibility.reducedMotion))
    );
    root.setAttribute(
      'data-high-contrast',
      String(Boolean(settings.accessibility.highContrast))
    );
    root.setAttribute(
      'data-large-text',
      String(Boolean(settings.accessibility.largeText))
    );
    root.setAttribute(
      'data-data-saver',
      String(Boolean(settings.dataSaver.enabled))
    );
  }, [settings.accessibility, settings.dataSaver.enabled]);

  // Fire real browser notifications ONLY for enabled categories when permission is granted.
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (window.Notification.permission !== 'granted') return;

    const latest = matchState?.latestBall;
    if (!latest?.seq || latest.seq <= lastNotifiedSeqRef.current) return;

    // Skip alerting on initial load snapshot.
    if (lastNotifiedSeqRef.current === 0) {
      lastNotifiedSeqRef.current = latest.seq;
      return;
    }
    lastNotifiedSeqRef.current = latest.seq;

    const n = settings.notifications;
    const label = String(latest.label || '').toUpperCase();
    let title = '';
    let body = '';

    if (label === 'WICKET' && n.wicketAlerts) {
      title = `WICKET! ${matchState.battingTeam?.shortName} ${matchState.score.runs}/${matchState.score.wickets}`;
      body = `Over ${matchState.score.overs} — wicket fallen in Krikbuzz Live!`;
    } else if (label === 'SIX' && n.sixAlerts) {
      title = `SIX! ${matchState.battingTeam?.shortName} ${matchState.score.runs}/${matchState.score.wickets}`;
      body = `Maximum hit in over ${matchState.score.overs}!`;
    } else if (label === 'FOUR' && n.fourAlerts) {
      title = `FOUR! ${matchState.battingTeam?.shortName} ${matchState.score.runs}/${matchState.score.wickets}`;
      body = `Boundary scored in over ${matchState.score.overs}!`;
    } else if (matchState.inningsStatus === 'completed' && n.matchResultAlerts) {
      title = `Match Update — ${matchState.battingTeam?.shortName} vs ${matchState.bowlingTeam?.shortName}`;
      body = matchState.inningsResult || `Innings completed at ${matchState.score.runs}/${matchState.score.wickets}.`;
    }

    if (title) {
      try {
        new window.Notification(title, { body, tag: `krikbuzz-${latest.seq}` });
      } catch {
        // Ignore restricted notification contexts.
      }
    }
  }, [matchState, settings.notifications]);

  const saveSettings = useCallback(
    async (patch) => {
      setError('');
      setSettings((prev) => mergeSettings(prev, patch));

      if (patch.theme === 'light' || patch.theme === 'dark') {
        setTheme(patch.theme);
      }

      if (!isAuthenticated) {
        flashSaved('Saved for this session.');
        return true;
      }

      setSaving(true);
      try {
        const res = await updateSettingsRequest(patch);
        const merged = mergeSettings(createDefaultSettings(), res?.settings);
        setSettings(merged);
        flashSaved();
        return true;
      } catch (err) {
        setError(err.message || 'Failed to save settings.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [isAuthenticated, setTheme, flashSaved]
  );

  const requestBrowserNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return 'unsupported';
    }
    try {
      const permission = await window.Notification.requestPermission();
      setNotificationPermission(permission);
      return permission;
    } catch {
      return window.Notification.permission;
    }
  }, []);

  const resetToDefaults = useCallback(() => {
    const defaults = createDefaultSettings();
    defaults.timezone.zone = detectUserTimeZone();
    return saveSettings(defaults);
  }, [saveSettings]);

  const value = useMemo(
    () => ({
      settings,
      loading,
      saving,
      error,
      savedNotice,
      notificationPermission,
      saveSettings,
      requestBrowserNotifications,
      resetToDefaults,
      clearError: () => setError(''),
    }),
    [
      settings,
      loading,
      saving,
      error,
      savedNotice,
      notificationPermission,
      saveSettings,
      requestBrowserNotifications,
      resetToDefaults,
    ]
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}
