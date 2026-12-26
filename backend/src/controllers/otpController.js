import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { Otp } from '../models/Otp.js';
import { User } from '../models/User.js';
import { sendOtpEmailAsync } from '../utils/mailer.js';
import { signAuthToken } from '../utils/token.js';
import {
  isValidEmail,
  normalizeEmail,
  normalizeName,
  validatePasswordStrength,
} from '../utils/validation.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const BCRYPT_ROUNDS = 10;
const OTP_BCRYPT_ROUNDS = 8;

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function isValidOtpFormat(otp) {
  return typeof otp === 'string' && /^\d{6}$/.test(otp.trim());
}

function formatUserResponse(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

/**
 * Step 1 of Signup with OTP:
 * Validate details, ensure email is not registered, save hashed pending signup + OTP, send code.
 */
export async function requestSignupOtp(req, res, next) {
  try {
    const name = normalizeName(req.body?.name);
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({
        message: 'Full name must be between 2 and 80 characters.',
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: 'Please provide a valid email address.',
      });
    }

    const passwordCheck = validatePasswordStrength(password);
    if (!passwordCheck.valid) {
      return res.status(400).json({ message: passwordCheck.message });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    const code = generateSixDigitOtp();
    const [codeHash, passwordHash] = await Promise.all([
      bcrypt.hash(code, OTP_BCRYPT_ROUNDS),
      bcrypt.hash(password, BCRYPT_ROUNDS),
    ]);

    await Otp.deleteMany({ email, purpose: 'signup' });
    await Otp.create({
      email,
      purpose: 'signup',
      codeHash,
      attempts: 0,
      pendingSignup: { name, passwordHash },
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    });

    const delivery = sendOtpEmailAsync({ to: email, code, purpose: 'signup' });

    const response = {
      message: 'Verification code sent to your email.',
      expiresInSeconds: OTP_TTL_MS / 1000,
    };

    if (!env.isProduction && delivery.deliveredVia === 'console') {
      response.devOtp = code;
    }

    return res.status(200).json(response);
  } catch (error) {
    return next(error);
  }
}

/**
 * Step 2 of Signup with OTP:
 * Verify 6-digit code, create User (always role: 'fan'), delete OTP, return JWT + user.
 */
export async function verifySignupOtp(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';

    if (!isValidEmail(email) || !isValidOtpFormat(otp)) {
      return res.status(400).json({
        message: 'Enter a valid email and 6-digit verification code.',
      });
    }

    const record = await Otp.findOne({ email, purpose: 'signup' }).sort({
      createdAt: -1,
    });

    if (!record || record.expiresAt <= new Date()) {
      return res.status(400).json({
        message: 'Verification code expired or not found. Please request a new code.',
      });
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      await Otp.deleteMany({ email, purpose: 'signup' });
      return res.status(429).json({
        message: 'Too many invalid attempts. Please request a new verification code.',
      });
    }

    const isMatch = await bcrypt.compare(otp, record.codeHash);
    if (!isMatch) {
      record.attempts += 1;
      await record.save();
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - record.attempts);
      return res.status(400).json({
        message: `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      await Otp.deleteMany({ email, purpose: 'signup' });
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    // Insert directly with pre-hashed password so pre('save') does not double-hash.
    const insertResult = await User.collection.insertOne({
      name: record.pendingSignup.name,
      email,
      password: record.pendingSignup.passwordHash,
      role: 'fan',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await Otp.deleteMany({ email, purpose: 'signup' });

    const user = await User.findById(insertResult.insertedId).select('-password');
    const token = signAuthToken(user);

    return res.status(201).json({
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Step 1 of Forgot Password:
 * Only registered accounts can receive a password reset OTP.
 * Unregistered (new) emails are rejected with 404.
 */
export async function requestForgotPasswordOtp(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: 'Please provide a valid email address.',
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        message: 'Mail does not exist.',
      });
    }

    const code = generateSixDigitOtp();
    const codeHash = await bcrypt.hash(code, OTP_BCRYPT_ROUNDS);

    await Otp.deleteMany({ email, purpose: 'forgot-password' });
    await Otp.create({
      email,
      purpose: 'forgot-password',
      codeHash,
      attempts: 0,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    });

    const delivery = sendOtpEmailAsync({
      to: email,
      code,
      purpose: 'forgot-password',
    });

    const response = {
      message: 'A 6-digit reset code has been sent to your email.',
      expiresInSeconds: OTP_TTL_MS / 1000,
    };

    if (!env.isProduction && delivery.deliveredVia === 'console') {
      response.devOtp = code;
    }

    return res.status(200).json(response);
  } catch (error) {
    return next(error);
  }
}

/**
 * Step 2 of Forgot Password:
 * Verify 6-digit OTP and replace user password with a new hashed password.
 */
export async function resetPasswordWithOtp(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const newPassword = req.body?.newPassword;

    if (!isValidEmail(email) || !isValidOtpFormat(otp)) {
      return res.status(400).json({
        message: 'Enter a valid email and 6-digit reset code.',
      });
    }

    const passwordCheck = validatePasswordStrength(newPassword);
    if (!passwordCheck.valid) {
      return res.status(400).json({ message: passwordCheck.message });
    }

    const record = await Otp.findOne({ email, purpose: 'forgot-password' }).sort({
      createdAt: -1,
    });

    if (!record || record.expiresAt <= new Date()) {
      return res.status(400).json({
        message: 'Reset code expired or invalid. Please request a new code.',
      });
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      await Otp.deleteMany({ email, purpose: 'forgot-password' });
      return res.status(429).json({
        message: 'Too many invalid attempts. Please request a new reset code.',
      });
    }

    const isMatch = await bcrypt.compare(otp, record.codeHash);
    if (!isMatch) {
      record.attempts += 1;
      await record.save();
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - record.attempts);
      return res.status(400).json({
        message: `Invalid reset code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      await Otp.deleteMany({ email, purpose: 'forgot-password' });
      return res.status(400).json({
        message: 'Unable to reset password for this account.',
      });
    }

    const isSamePassword = await user.comparePassword(newPassword);
    if (isSamePassword) {
      return res.status(400).json({
        message: 'New password cannot be the same as your old password.',
      });
    }

    user.password = newPassword;
    await user.save();

    await Otp.deleteMany({ email, purpose: 'forgot-password' });

    return res.status(200).json({
      message: 'Password updated successfully. You can now log in.',
    });
  } catch (error) {
    return next(error);
  }
}
