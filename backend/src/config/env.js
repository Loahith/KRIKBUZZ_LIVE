import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

if (!process.env.JWT_SECRET) {
  if (isProduction) {
    throw new Error('JWT_SECRET must be set in production.');
  }
  console.warn(
    '[config] Warning: JWT_SECRET is not set in server/.env. Using an ephemeral development fallback — set JWT_SECRET before deploying.'
  );
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/krikbuzz-live',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me-in-server-env-file',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@krikbuzzlive.local',
  },
  resend: {
    apiKey: process.env.RESEND_API_KEY || '',
    from: process.env.RESEND_FROM || 'Krikbuzz Live <onboarding@resend.dev>',
  },
  emailWebhook: {
    url: process.env.EMAIL_WEBHOOK_URL || '',
    secret: process.env.EMAIL_WEBHOOK_SECRET || '',
  },
};

export function isEmailWebhookConfigured() {
  return Boolean(env.emailWebhook.url);
}

export function isResendConfigured() {
  return Boolean(env.resend.apiKey);
}

export function isSmtpConfigured() {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
}
