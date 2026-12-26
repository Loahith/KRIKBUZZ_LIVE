import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Mail } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthShell } from '../../components/auth/AuthShell';
import { OtpInput } from '../../components/auth/OtpInput';
import { PasswordField } from '../../components/auth/PasswordField';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  requestForgotPasswordOtpRequest,
  resetPasswordWithOtpRequest,
} from '../../services/authService';
import {
  EMAIL_REGEX,
  getPasswordStrength,
  isPasswordAcceptable,
} from '../../utils/passwordStrength';
import styles from './Auth.module.css';

const RESEND_COOLDOWN_SECONDS = 30;

export function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState('email'); // 'email' | 'reset'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = useMemo(
    () => getPasswordStrength(newPassword),
    [newPassword]
  );

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined;
    }
    const timer = window.setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function handleRequestOtp(event) {
    event.preventDefault();
    setServerError('');
    setInfoMessage('');

    if (!EMAIL_REGEX.test(email.trim())) {
      setFieldErrors({ email: 'Enter a valid email address.' });
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const data = await requestForgotPasswordOtpRequest({ email: email.trim() });
      setDevOtp(data.devOtp || '');
      setInfoMessage(data.message);
      setOtp('');
      setStep('reset');
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      setServerError(error.message || 'Could not send reset code.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendOtp() {
    if (cooldown > 0 || isSubmitting) {
      return;
    }
    setServerError('');
    setInfoMessage('');
    setIsSubmitting(true);
    try {
      const data = await requestForgotPasswordOtpRequest({ email: email.trim() });
      setDevOtp(data.devOtp || '');
      setInfoMessage('A new reset code has been sent to your email.');
      setOtp('');
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      setServerError(error.message || 'Could not resend reset code.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault();
    setServerError('');

    const errors = {};
    if (!/^\d{6}$/.test(otp)) {
      errors.otp = 'Enter the full 6-digit reset code.';
    }
    if (!isPasswordAcceptable(newPassword)) {
      errors.newPassword =
        'Use at least 8 characters with uppercase, lowercase, and a number.';
    }
    if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await resetPasswordWithOtpRequest({
        email: email.trim(),
        otp,
        newPassword,
      });
      navigate('/login', {
        replace: true,
        state: { successMessage: data.message },
      });
    } catch (error) {
      setServerError(error.message || 'Could not reset password.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <div className={styles.wrapper}>
        <div className={styles.card}>
        <div className={styles.header}>
          <Badge variant="primary">Password Reset</Badge>
          <h1 className={styles.title}>
            {step === 'email' ? 'Forgot password?' : 'Set a new password'}
          </h1>
          <p className={styles.subtitle}>
            {step === 'email'
              ? 'Enter your registered email and we will send a 6-digit OTP to reset your password.'
              : `Enter the 6-digit code sent to ${email.trim()} and choose a new password.`}
          </p>
        </div>

        {step === 'email' ? (
          <form className={styles.form} onSubmit={handleRequestOtp} noValidate>
            {serverError && (
              <div className={styles.alert} role="alert">
                {serverError}
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="forgot-email" className={styles.label}>
                Email Address
              </label>
              <div
                className={`${styles.inputWrap} ${fieldErrors.email ? styles.hasError : ''}`}
              >
                <span className={styles.leadingIcon} aria-hidden="true">
                  <Mail size={16} strokeWidth={2.1} />
                </span>
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors({});
                    }
                  }}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={styles.input}
                />
              </div>
              {fieldErrors.email && (
                <p className={styles.errorText} role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Sending code...' : 'Send Reset Code'}
              {!isSubmitting && <ArrowRight size={16} aria-hidden="true" />}
            </Button>
          </form>
        ) : (
          <form className={styles.form} onSubmit={handleResetPassword} noValidate>
            {serverError && (
              <div className={styles.alert} role="alert">
                {serverError}
              </div>
            )}

            {infoMessage && (
              <div className={styles.successAlert} role="status">
                {infoMessage}
              </div>
            )}

            {devOtp && (
              <div className={styles.devOtpBanner}>
                Development mode (SMTP not configured): your OTP is{' '}
                <span className={styles.devOtpCode}>{devOtp}</span>
              </div>
            )}

            <OtpInput
              label="Enter 6-digit OTP"
              value={otp}
              onChange={(next) => {
                setOtp(next);
                if (fieldErrors.otp) {
                  setFieldErrors((prev) => ({ ...prev, otp: '' }));
                }
              }}
              error={fieldErrors.otp}
              disabled={isSubmitting}
            />

            <PasswordField
              id="reset-new-password"
              name="newPassword"
              label="New Password"
              autoComplete="new-password"
              placeholder="Create a strong password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                if (fieldErrors.newPassword) {
                  setFieldErrors((prev) => ({ ...prev, newPassword: '' }));
                }
              }}
              error={fieldErrors.newPassword}
              disabled={isSubmitting}
            />

            {newPassword && (
              <div className={styles.strengthBox} aria-live="polite">
                <div className={styles.strengthHeader}>
                  <span className={styles.strengthLabel}>Password strength</span>
                  <span
                    className={`${styles.strengthValue} ${styles[`tone-${strength.tone}`]}`}
                  >
                    {strength.label}
                  </span>
                </div>
                <div className={styles.meterTrack}>
                  <div
                    className={`${styles.meterFill} ${styles[`fill-${strength.tone}`]}`}
                    style={{ width: `${(strength.score / 5) * 100}%` }}
                  />
                </div>
              </div>
            )}

            <PasswordField
              id="reset-confirm-password"
              name="confirmPassword"
              label="Confirm New Password"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }
              }}
              error={fieldErrors.confirmPassword}
              disabled={isSubmitting}
            />

            <div className={styles.resendRow}>
              <button
                type="button"
                className={styles.textButton}
                onClick={() => {
                  setStep('email');
                  setServerError('');
                  setInfoMessage('');
                  setFieldErrors({});
                }}
              >
                Change email
              </button>

              <button
                type="button"
                className={styles.textButton}
                onClick={handleResendOtp}
                disabled={cooldown > 0 || isSubmitting}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Resetting password...' : 'Reset Password'}
            </Button>
          </form>
        )}

        <p className={styles.footer}>
          Remembered your password?{' '}
          <Link to="/login" className={styles.footerLink}>
            Back to login
          </Link>
        </p>
        </div>
      </div>
    </AuthShell>
  );
}
