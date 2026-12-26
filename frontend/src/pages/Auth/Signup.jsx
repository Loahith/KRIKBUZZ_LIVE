import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Mail, User } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../../components/auth/AuthShell';
import { OtpInput } from '../../components/auth/OtpInput';
import { PasswordField } from '../../components/auth/PasswordField';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import {
  EMAIL_REGEX,
  getPasswordStrength,
  isPasswordAcceptable,
} from '../../utils/passwordStrength';
import styles from './Auth.module.css';

const RESEND_COOLDOWN_SECONDS = 30;

export function Signup() {
  const { requestSignupOtp, verifySignupOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const destination = location.state?.from?.pathname || '/';

  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined;
    }
    const timer = window.setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function validateDetails() {
    const errors = {};
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      errors.name = 'Full name must be between 2 and 80 characters.';
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!isPasswordAcceptable(password)) {
      errors.password =
        'Use at least 8 characters with uppercase, lowercase, and a number.';
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  }

  async function handleRequestOtp(event) {
    event.preventDefault();
    setServerError('');
    setInfoMessage('');

    const errors = validateDetails();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await requestSignupOtp({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setDevOtp(data.devOtp || '');
      setInfoMessage(data.message || 'Verification code sent to your email.');
      setOtp('');
      setStep('otp');
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      setServerError(error.message || 'Could not send verification code.');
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
      const data = await requestSignupOtp({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setDevOtp(data.devOtp || '');
      setInfoMessage('A new verification code has been sent.');
      setOtp('');
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      setServerError(error.message || 'Could not resend code.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault();
    setServerError('');

    if (!/^\d{6}$/.test(otp)) {
      setFieldErrors({ otp: 'Enter the full 6-digit verification code.' });
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await verifySignupOtp({
        email: email.trim(),
        otp,
      });
      navigate(destination, { replace: true });
    } catch (error) {
      setServerError(error.message || 'Invalid verification code.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <div className={styles.wrapper}>
        <div className={styles.card}>
        <div className={styles.header}>
          <Badge variant="primary">
            {step === 'details' ? 'Fan Account' : 'Email Verification'}
          </Badge>
          <h1 className={styles.title}>
            {step === 'details' ? 'Create your account' : 'Verify your email'}
          </h1>
          <p className={styles.subtitle}>
            {step === 'details'
              ? 'Join Krikbuzz Live as a fan. We will verify your email with a 6-digit OTP.'
              : `Enter the 6-digit code sent to ${email.trim()}. Codes expire in 10 minutes.`}
          </p>
        </div>

        {step === 'details' ? (
          <form className={styles.form} onSubmit={handleRequestOtp} noValidate>
            {serverError && (
              <div className={styles.alert} role="alert">
                {serverError}
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="signup-name" className={styles.label}>
                Full Name
              </label>
              <div
                className={`${styles.inputWrap} ${fieldErrors.name ? styles.hasError : ''}`}
              >
                <span className={styles.leadingIcon} aria-hidden="true">
                  <User size={16} strokeWidth={2.1} />
                </span>
                <input
                  id="signup-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your full name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: '' }));
                    }
                  }}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.name)}
                  className={styles.input}
                />
              </div>
              {fieldErrors.name && (
                <p className={styles.errorText} role="alert">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="signup-email" className={styles.label}>
                Email Address
              </label>
              <div
                className={`${styles.inputWrap} ${fieldErrors.email ? styles.hasError : ''}`}
              >
                <span className={styles.leadingIcon} aria-hidden="true">
                  <Mail size={16} strokeWidth={2.1} />
                </span>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: '' }));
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

            <PasswordField
              id="signup-password"
              name="password"
              label="Password"
              autoComplete="new-password"
              placeholder="Create a strong password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: '' }));
                }
              }}
              error={fieldErrors.password}
              disabled={isSubmitting}
            />

            {password && (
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
                <div className={styles.checksList}>
                  <span className={strength.checks.minLength ? styles.checkMet : ''}>
                    {strength.checks.minLength ? '✓' : '•'} 8+ characters
                  </span>
                  <span className={strength.checks.hasUpper ? styles.checkMet : ''}>
                    {strength.checks.hasUpper ? '✓' : '•'} Uppercase letter
                  </span>
                  <span className={strength.checks.hasLower ? styles.checkMet : ''}>
                    {strength.checks.hasLower ? '✓' : '•'} Lowercase letter
                  </span>
                  <span className={strength.checks.hasNumber ? styles.checkMet : ''}>
                    {strength.checks.hasNumber ? '✓' : '•'} Number
                  </span>
                </div>
              </div>
            )}

            <PasswordField
              id="signup-confirm-password"
              name="confirmPassword"
              label="Confirm Password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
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

            <Button
              type="submit"
              variant="primary"
              size="md"
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Sending code...' : 'Send Verification Code'}
              {!isSubmitting && <ArrowRight size={16} aria-hidden="true" />}
            </Button>
          </form>
        ) : (
          <form className={styles.form} onSubmit={handleVerifyOtp} noValidate>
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
                  setFieldErrors({});
                }
              }}
              error={fieldErrors.otp}
              disabled={isSubmitting}
            />

            <div className={styles.resendRow}>
              <button
                type="button"
                className={styles.textButton}
                onClick={() => {
                  setStep('details');
                  setServerError('');
                  setInfoMessage('');
                  setFieldErrors({});
                }}
              >
                Edit details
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
              {isSubmitting ? 'Verifying...' : 'Verify & Create Account'}
            </Button>
          </form>
        )}

        <p className={styles.footer}>
          Already have an account?{' '}
          <Link to="/login" state={location.state} className={styles.footerLink}>
            Log in
          </Link>
        </p>
        </div>
      </div>
    </AuthShell>
  );
}
