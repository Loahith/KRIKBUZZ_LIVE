import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Clock,
  Compass,
  Gauge,
  Lock,
  Palette,
  RotateCcw,
  Shield,
} from 'lucide-react';
import { Card } from '../../components/common/Card';
import { CricketBallToggle } from '../../components/common/CricketBallToggle';
import { PageHeader } from '../../components/common/PageHeader';
import { triggerProductTour } from '../../data/tourSteps';
import { useSettings } from '../../hooks/useSettings';
import { useTheme } from '../../hooks/useTheme';
import {
  detectUserTimeZone,
  formatTimeWithSettings,
  TIMEZONE_OPTIONS,
} from '../../services/settingsService';
import styles from './Settings.module.css';

function SettingSwitch({ checked, onChange, label, description }) {
  return (
    <div className={styles.row}>
      <div className={styles.rowText}>
        <span className={styles.rowLabel}>{label}</span>
        {description && <span className={styles.rowDesc}>{description}</span>}
      </div>
      <CricketBallToggle
        checked={checked}
        onChange={() => onChange(!checked)}
        label={label}
        showThemeIcons={false}
      />
    </div>
  );
}

const NOTIFICATION_ITEMS = [
  { key: 'wicketAlerts', label: 'Wicket alerts', desc: 'Instant alert whenever a wicket falls' },
  { key: 'fourAlerts', label: 'Four alerts', desc: 'Notify on boundary fours' },
  { key: 'sixAlerts', label: 'Six alerts', desc: 'Notify on massive sixes' },
  { key: 'matchStartAlerts', label: 'Match start alerts', desc: 'Alert when live play begins' },
  { key: 'matchResultAlerts', label: 'Match result alerts', desc: 'Final score & winner summary' },
  { key: 'importantUpdates', label: 'Important match updates', desc: 'Powerplay, innings break & key moments' },
  { key: 'predictionReminders', label: 'Prediction reminders', desc: 'Remind before the next over locks' },
];

export function Settings() {
  const { isDark, toggleTheme } = useTheme();
  const {
    settings,
    loading,
    saving,
    error,
    savedNotice,
    notificationPermission,
    saveSettings,
    requestBrowserNotifications,
    resetToDefaults,
  } = useSettings();

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleThemeToggle = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    toggleTheme();
    saveSettings({ theme: nextTheme });
  };

  const handleNotificationToggle = async (key, nextVal) => {
    if (nextVal && notificationPermission === 'default') {
      await requestBrowserNotifications();
    }
    saveSettings({ notifications: { [key]: nextVal } });
  };

  const detectedZone = detectUserTimeZone();
  const allZones = TIMEZONE_OPTIONS.includes(detectedZone)
    ? TIMEZONE_OPTIONS
    : [detectedZone, ...TIMEZONE_OPTIONS];

  return (
    <div className={styles.page}>
      <PageHeader
        title="Settings"
        subtitle="Manage your appearance, alerts, privacy, teams, timezone, and accessibility"
        action={
          <button
            type="button"
            onClick={resetToDefaults}
            disabled={saving || loading}
            className={styles.resetBtn}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset Defaults
          </button>
        }
      />

      {(loading || saving || savedNotice || error) && (
        <div
          className={`${styles.statusBar} ${
            error ? styles.statusError : savedNotice ? styles.statusSuccess : ''
          }`}
          role="status"
          aria-live="polite"
        >
          {error
            ? error
            : loading
              ? 'Loading your saved settings…'
              : saving
                ? 'Saving changes…'
                : savedNotice}
        </div>
      )}

      {/* 1. Appearance */}
      <Card padding="lg" className={styles.themeCard}>
        <div className={styles.sectionHead}>
          <span className={styles.iconBox} aria-hidden="true">
            <Palette size={22} strokeWidth={2} />
          </span>
          <div>
            <h2 className={styles.sectionTitle}>Appearance</h2>
            <p className={styles.description}>
              Switch between Light Mode and Dark Mode with the cricket ball toggle.
              Synced to your account across sessions.
            </p>
          </div>
        </div>

        <div className={styles.toggleWrap}>
          <CricketBallToggle
            checked={isDark}
            onChange={handleThemeToggle}
            label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            showStateText
          />
        </div>
      </Card>

      {/* 2. Notifications */}
      <Card padding="lg" className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.sectionHead}>
            <span className={styles.iconBox} aria-hidden="true">
              <Bell size={21} strokeWidth={2} />
            </span>
            <div>
              <h2 className={styles.sectionTitle}>Notifications</h2>
              <p className={styles.description}>
                Choose which live match alerts appear in your browser.
              </p>
            </div>
          </div>

          <div className={styles.permWrap}>
            {notificationPermission === 'granted' && (
              <span className={styles.permBadgeOk}>
                <Check size={13} aria-hidden="true" />
                Allowed
              </span>
            )}
            {notificationPermission === 'denied' && (
              <span className={styles.permBadgeWarn}>Blocked in browser</span>
            )}
            {notificationPermission === 'unsupported' && (
              <span className={styles.permBadgeWarn}>Unsupported browser</span>
            )}
            {notificationPermission === 'default' && (
              <button
                type="button"
                onClick={requestBrowserNotifications}
                className={styles.permBtn}
              >
                Allow Alerts
              </button>
            )}
          </div>
        </div>

        <div className={styles.rows}>
          {NOTIFICATION_ITEMS.map((item) => (
            <SettingSwitch
              key={item.key}
              label={item.label}
              description={item.desc}
              checked={Boolean(settings.notifications[item.key])}
              onChange={(val) => handleNotificationToggle(item.key, val)}
            />
          ))}
        </div>
      </Card>

      {/* 3. Data Saver */}
      <Card padding="lg" className={styles.card}>
        <div className={styles.sectionHead}>
          <span className={styles.iconBox} aria-hidden="true">
            <Gauge size={21} strokeWidth={2} />
          </span>
          <div>
            <h2 className={styles.sectionTitle}>Data Saver</h2>
            <p className={styles.description}>
              Lower background bandwidth while keeping live score updates accurate.
            </p>
          </div>
        </div>

        <div className={styles.rows}>
          <SettingSwitch
            label="Enable Data Saver"
            description="Master switch to minimize non-essential network usage"
            checked={Boolean(settings.dataSaver.enabled)}
            onChange={(val) => saveSettings({ dataSaver: { enabled: val } })}
          />
          <SettingSwitch
            label="Reduce background refreshes"
            description="Pause extra API polling when tabs are idle"
            checked={Boolean(settings.dataSaver.reduceBackgroundRefreshes)}
            onChange={(val) =>
              saveSettings({ dataSaver: { reduceBackgroundRefreshes: val } })
            }
          />
          <SettingSwitch
            label="Optimize image loading"
            description="Prefer lightweight image loading on slower connections"
            checked={Boolean(settings.dataSaver.optimizeImages)}
            onChange={(val) =>
              saveSettings({ dataSaver: { optimizeImages: val } })
            }
          />
          <SettingSwitch
            label="Disable automatic media"
            description="Avoid loading non-essential media automatically"
            checked={Boolean(settings.dataSaver.disableAutoMedia)}
            onChange={(val) =>
              saveSettings({ dataSaver: { disableAutoMedia: val } })
            }
          />
        </div>
      </Card>

      {/* 4. Account Privacy */}
      <Card padding="lg" className={styles.card}>
        <div className={styles.sectionHead}>
          <span className={styles.iconBox} aria-hidden="true">
            <Shield size={21} strokeWidth={2} />
          </span>
          <div>
            <h2 className={styles.sectionTitle}>Account Privacy</h2>
            <p className={styles.description}>
              Control what other fans see on your profile and public leaderboard.
            </p>
          </div>
        </div>

        <div className={styles.rows}>
          <div className={styles.row}>
            <div className={styles.rowText}>
              <span className={styles.rowLabel}>
                <Lock size={14} aria-hidden="true" className={styles.inlineIcon} />
                Profile visibility
              </span>
              <span className={styles.rowDesc}>
                Choose whether your profile is Public or Private
              </span>
            </div>
            <div className={styles.segmented} role="group" aria-label="Profile visibility">
              {['public', 'private'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    saveSettings({ privacy: { profileVisibility: mode } })
                  }
                  aria-pressed={settings.privacy.profileVisibility === mode}
                  className={`${styles.segBtn} ${
                    settings.privacy.profileVisibility === mode
                      ? styles.segActive
                      : ''
                  }`}
                >
                  {mode === 'public' ? 'Public' : 'Private'}
                </button>
              ))}
            </div>
          </div>

          <SettingSwitch
            label="Show profile information"
            description="Allow displaying your fan profile details"
            checked={Boolean(settings.privacy.showProfileInfo)}
            onChange={(val) =>
              saveSettings({ privacy: { showProfileInfo: val } })
            }
          />
          <SettingSwitch
            label="Show on leaderboard"
            description="Hide your name & score from the public match leaderboard when OFF"
            checked={Boolean(settings.privacy.showOnLeaderboard)}
            onChange={(val) =>
              saveSettings({ privacy: { showOnLeaderboard: val } })
            }
          />
          <SettingSwitch
            label="Show match activity"
            description="Allow displaying prediction and community activity"
            checked={Boolean(settings.privacy.showActivity)}
            onChange={(val) =>
              saveSettings({ privacy: { showActivity: val } })
            }
          />
        </div>
      </Card>

      {/* 5. Timezone & Format */}
      <Card padding="lg" className={styles.card}>
        <div className={styles.sectionHead}>
          <span className={styles.iconBox} aria-hidden="true">
            <Clock size={21} strokeWidth={2} />
          </span>
          <div>
            <h2 className={styles.sectionTitle}>Timezone &amp; Format</h2>
            <p className={styles.description}>
              Display match schedules and live timestamps using your preferred timezone.
            </p>
          </div>
        </div>

        <div className={styles.rows}>
          <SettingSwitch
            label="Automatic timezone detection"
            description={`Detected device timezone: ${detectedZone}`}
            checked={Boolean(settings.timezone.autoDetect)}
            onChange={(val) =>
              saveSettings({
                timezone: {
                  autoDetect: val,
                  zone: val ? detectedZone : settings.timezone.zone,
                },
              })
            }
          />

          <div className={styles.row}>
            <div className={styles.rowText}>
              <label htmlFor="settings-timezone-select" className={styles.rowLabel}>
                Manual timezone
              </label>
              <span className={styles.rowDesc}>
                Used when automatic detection is turned off
              </span>
            </div>
            <select
              id="settings-timezone-select"
              className={styles.select}
              value={
                settings.timezone.autoDetect
                  ? detectedZone
                  : settings.timezone.zone
              }
              disabled={settings.timezone.autoDetect}
              onChange={(e) =>
                saveSettings({ timezone: { zone: e.target.value } })
              }
            >
              {allZones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.row}>
            <div className={styles.rowText}>
              <span className={styles.rowLabel}>Time format</span>
              <span className={styles.rowDesc}>
                Live preview:{' '}
                <strong className="tabular-nums">
                  {formatTimeWithSettings(now, settings.timezone)}
                </strong>
              </span>
            </div>
            <div className={styles.segmented} role="group" aria-label="Time format">
              {['12h', '24h'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => saveSettings({ timezone: { timeFormat: fmt } })}
                  aria-pressed={settings.timezone.timeFormat === fmt}
                  className={`${styles.segBtn} ${
                    settings.timezone.timeFormat === fmt ? styles.segActive : ''
                  }`}
                >
                  {fmt === '12h' ? '12-hour' : '24-hour'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Help & Product Walkthrough */}
      <Card padding="lg" className={styles.themeCard} data-tour="tour-replay">
        <div className={styles.sectionHead}>
          <span className={styles.iconBox} aria-hidden="true">
            <Compass size={21} strokeWidth={2} />
          </span>
          <div>
            <h2 className={styles.sectionTitle}>Interactive Guide &amp; Tour</h2>
            <p className={styles.description}>
              Replay the step-by-step Krikbuzz Live walkthrough covering live
              scoring, commentary, predictions, fan chat, and AI Ask the Match.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={triggerProductTour}
          className={styles.permBtn}
        >
          Restart Tour
        </button>
      </Card>
    </div>
  );
}
