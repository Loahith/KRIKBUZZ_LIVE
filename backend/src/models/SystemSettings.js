import mongoose from 'mongoose';

export const DEFAULT_SYSTEM_SETTINGS = {
  key: 'global',
  platformName: 'Krikbuzz Live',
  maintenanceMode: false,
  registrationsEnabled: true,
  chatEnabled: true,
  commentaryEnabled: true,
  predictionsEnabled: true,
  defaultTheme: 'light',
  supportedLanguages: ['en', 'ta'],
  announcement: '',
};

const systemSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    platformName: { type: String, trim: true, maxlength: 80, default: 'Krikbuzz Live' },
    maintenanceMode: { type: Boolean, default: false },
    registrationsEnabled: { type: Boolean, default: true },
    chatEnabled: { type: Boolean, default: true },
    commentaryEnabled: { type: Boolean, default: true },
    predictionsEnabled: { type: Boolean, default: true },
    defaultTheme: { type: String, enum: ['light', 'dark'], default: 'light' },
    supportedLanguages: { type: [String], default: ['en', 'ta'] },
    announcement: { type: String, trim: true, maxlength: 400, default: '' },
  },
  { timestamps: true }
);

export const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema);
