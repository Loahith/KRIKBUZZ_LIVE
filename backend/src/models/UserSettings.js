import mongoose from 'mongoose';

export const ALLOWED_TEAMS = ['IND', 'AUS', 'ENG', 'SA', 'NZ', 'PAK', 'WI', 'SL'];

export const DEFAULT_USER_SETTINGS = {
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
    zone: 'Asia/Kolkata',
    timeFormat: '12h',
  },
  accessibility: {
    reducedMotion: false,
    highContrast: false,
    largeText: false,
  },
};

const userSettingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: DEFAULT_USER_SETTINGS.theme,
    },
    notifications: {
      wicketAlerts: { type: Boolean, default: DEFAULT_USER_SETTINGS.notifications.wicketAlerts },
      fourAlerts: { type: Boolean, default: DEFAULT_USER_SETTINGS.notifications.fourAlerts },
      sixAlerts: { type: Boolean, default: DEFAULT_USER_SETTINGS.notifications.sixAlerts },
      matchStartAlerts: { type: Boolean, default: DEFAULT_USER_SETTINGS.notifications.matchStartAlerts },
      matchResultAlerts: { type: Boolean, default: DEFAULT_USER_SETTINGS.notifications.matchResultAlerts },
      importantUpdates: { type: Boolean, default: DEFAULT_USER_SETTINGS.notifications.importantUpdates },
      predictionReminders: { type: Boolean, default: DEFAULT_USER_SETTINGS.notifications.predictionReminders },
    },
    dataSaver: {
      enabled: { type: Boolean, default: DEFAULT_USER_SETTINGS.dataSaver.enabled },
      reduceBackgroundRefreshes: { type: Boolean, default: DEFAULT_USER_SETTINGS.dataSaver.reduceBackgroundRefreshes },
      optimizeImages: { type: Boolean, default: DEFAULT_USER_SETTINGS.dataSaver.optimizeImages },
      disableAutoMedia: { type: Boolean, default: DEFAULT_USER_SETTINGS.dataSaver.disableAutoMedia },
    },
    privacy: {
      profileVisibility: {
        type: String,
        enum: ['public', 'private'],
        default: DEFAULT_USER_SETTINGS.privacy.profileVisibility,
      },
      showProfileInfo: { type: Boolean, default: DEFAULT_USER_SETTINGS.privacy.showProfileInfo },
      showOnLeaderboard: { type: Boolean, default: DEFAULT_USER_SETTINGS.privacy.showOnLeaderboard },
      showActivity: { type: Boolean, default: DEFAULT_USER_SETTINGS.privacy.showActivity },
    },
    preferredTeams: {
      type: [String],
      default: () => [...DEFAULT_USER_SETTINGS.preferredTeams],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.every((code) => ALLOWED_TEAMS.includes(code));
        },
        message: 'Invalid preferred team code.',
      },
    },
    timezone: {
      autoDetect: { type: Boolean, default: DEFAULT_USER_SETTINGS.timezone.autoDetect },
      zone: { type: String, trim: true, maxlength: 64, default: DEFAULT_USER_SETTINGS.timezone.zone },
      timeFormat: {
        type: String,
        enum: ['12h', '24h'],
        default: DEFAULT_USER_SETTINGS.timezone.timeFormat,
      },
    },
    accessibility: {
      reducedMotion: { type: Boolean, default: DEFAULT_USER_SETTINGS.accessibility.reducedMotion },
      highContrast: { type: Boolean, default: DEFAULT_USER_SETTINGS.accessibility.highContrast },
      largeText: { type: Boolean, default: DEFAULT_USER_SETTINGS.accessibility.largeText },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.userId;
        return ret;
      },
    },
  }
);

export const UserSettings = mongoose.model('UserSettings', userSettingsSchema);
