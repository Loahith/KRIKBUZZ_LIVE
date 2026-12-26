import nodemailer from 'nodemailer';
import { env, isSmtpConfigured } from '../config/env.js';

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

/**
 * Sends a 6-digit OTP email via SMTP when configured.
 * In development without SMTP credentials, logs the OTP to the server console
 * and returns `deliveredVia: 'console'` so local testing works immediately.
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

  const transporter = getTransporter();
  if (!transporter) {
    if (env.isProduction) {
      throw new Error('SMTP email service is not configured.');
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
 * return immediately instead of waiting on slow SMTP handshakes.
 */
export function sendOtpEmailAsync({ to, code, purpose }) {
  const transporter = getTransporter();
  if (!transporter) {
    if (env.isProduction) {
      throw new Error('SMTP email service is not configured.');
    }
    console.log(`[otp][dev-console] ${purpose} OTP for ${to}: ${code}`);
    return { deliveredVia: 'console' };
  }

  sendOtpEmail({ to, code, purpose }).catch((err) => {
    console.error(`[otp][smtp] Failed to deliver ${purpose} OTP to ${to}: ${err.message}`);
    cachedTransporter = null;
  });

  return { deliveredVia: 'smtp-queued' };
}
