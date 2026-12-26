import nodemailer from 'nodemailer';
import {
  env,
  isEmailWebhookConfigured,
  isResendConfigured,
  isSmtpConfigured,
} from '../config/env.js';

let cachedTransporter = null;

function getTransporter() {
  if (!isSmtpConfigured()) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      pool: true,
      maxConnections: 3,
      maxMessages: 100,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return cachedTransporter;
}

async function sendViaWebhook({ to, subject, text, html, code, purpose }) {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (env.emailWebhook.secret) {
    headers.Authorization = `Bearer ${env.emailWebhook.secret}`;
    headers['x-webhook-secret'] = env.emailWebhook.secret;
  }

  const response = await fetch(env.emailWebhook.url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      from: env.resend.from || env.smtp.from,
      to,
      subject,
      text,
      html,
      code,
      purpose,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(`Email webhook error ${response.status}: ${errorBody || response.statusText}`);
  }
}

async function sendViaResend({ to, subject, text, html }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.resend.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.resend.from,
      to: [to],
      subject,
      text,
      html,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(`Resend API error ${response.status}: ${errorBody || response.statusText}`);
  }

  return response.json().catch(() => ({}));
}

/**
 * Sends a 6-digit OTP email using the first configured provider:
 * 1) Email Webhook (HTTPS POST to EMAIL_WEBHOOK_URL)
 * 2) Resend (HTTPS API)
 * 3) SMTP (Nodemailer)
 * In development without email credentials, logs the OTP to the server console.
 */
export async function sendOtpEmail({ to, code, purpose }) {
  const isSignup = purpose === 'signup';
  const subject = isSignup
    ? 'Krikbuzz Live — Verify your email'
    : 'Krikbuzz Live — Password reset code';
  const heading = isSignup
    ? 'Verify your Krikbuzz Live account'
    : 'Reset your Krikbuzz Live password';
  const description = isSignup
    ? 'Enter the 6-digit verification code below to complete your registration.'
    : 'Enter the 6-digit verification code below to reset your password.';

  const text = `${heading}\n\n${description}\n\nYour code: ${code}\n\nThis code expires in 10 minutes. If you did not request this, you can safely ignore this email.`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e5e5; border-radius: 12px;">
      <div style="border-left: 4px solid #D62828; padding-left: 12px; margin-bottom: 18px;">
        <h2 style="margin: 0; color: #151515; font-size: 20px;">Krikbuzz Live</h2>
      </div>
      <h3 style="margin: 0 0 8px; color: #151515; font-size: 16px;">${heading}</h3>
      <p style="margin: 0 0 18px; color: #333333; font-size: 14px; line-height: 1.5;">${description}</p>
      <div style="background: #F5F5F5; border-radius: 10px; padding: 14px; text-align: center; letter-spacing: 8px; font-size: 28px; font-weight: 800; color: #D62828;">
        ${code}
      </div>
      <p style="margin: 18px 0 0; color: #666666; font-size: 12px;">
        This code expires in 10 minutes. If you did not request this, you can safely ignore this email.
      </p>
    </div>
  `;

  if (isEmailWebhookConfigured()) {
    await sendViaWebhook({ to, subject, text, html, code, purpose });
    return { deliveredVia: 'webhook' };
  }

  if (isResendConfigured()) {
    await sendViaResend({ to, subject, text, html });
    return { deliveredVia: 'resend' };
  }

  const transporter = getTransporter();
  if (!transporter) {
    if (env.isProduction) {
      throw new Error(
        'Email service is not configured. Set EMAIL_WEBHOOK_URL, RESEND_API_KEY, or SMTP settings.'
      );
    }
    console.log(`[otp][dev-console] ${purpose} OTP for ${to}: ${code}`);
    return { deliveredVia: 'console' };
  }

  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });

  return { deliveredVia: 'smtp' };
}

/**
 * Dispatches the OTP email in the background so HTTP signup/reset requests
 * return immediately instead of waiting on external email providers.
 */
export function sendOtpEmailAsync({ to, code, purpose }) {
  const useWebhook = isEmailWebhookConfigured();
  const useResend = !useWebhook && isResendConfigured();
  const useSmtp = !useWebhook && !useResend && Boolean(getTransporter());

  if (!useWebhook && !useResend && !useSmtp) {
    if (env.isProduction) {
      throw new Error(
        'Email service is not configured. Set EMAIL_WEBHOOK_URL, RESEND_API_KEY, or SMTP settings.'
      );
    }
    console.log(`[otp][dev-console] ${purpose} OTP for ${to}: ${code}`);
    return { deliveredVia: 'console' };
  }

  const provider = useWebhook ? 'webhook' : useResend ? 'resend' : 'smtp';
  sendOtpEmail({ to, code, purpose }).catch((err) => {
    console.error(`[otp][${provider}] Failed to deliver ${purpose} OTP to ${to}: ${err.message}`);
    if (useSmtp) {
      cachedTransporter = null;
    }
  });

  return { deliveredVia: `${provider}-queued` };
}
