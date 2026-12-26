import { useState } from 'react';
import { ArrowRight, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../../components/auth/AuthShell';
import { PasswordField } from '../../components/auth/PasswordField';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { EMAIL_REGEX } from '../../utils/passwordStrength';
import styles from './Auth.module.css';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const destination = location.state?.from?.pathname || '/';
  const successMessage = location.state?.successMessage || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validate() {
    const errors = {};
    if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Enter your password.';
    }
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(destination, { replace: true });
    } catch (error) {
      setServerError(error.message || 'Login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <div className={styles.wrapper}>
        <div className={styles.card}>
          <div className={styles.header}>
            <Badge variant="primary">Member Login</Badge>
            <h1 className={styles.title}>Welcome back!</h1>
            <p className={styles.subtitle}>
              Sign in to your account to continue your cricket journey.
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {successMessage && (
              <div className={styles.successAlert} role="status">
                {successMessage}
              </div>
            )}

            {serverError && (
              <div className={styles.alert} role="alert">
                {serverError}
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="login-email" className={styles.label}>
                Email Address
              </label>
              <div
                className={`${styles.inputWrap} ${fieldErrors.email ? styles.hasError : ''}`}
              >
                <span className={styles.leadingIcon} aria-hidden="true">
                  <Mail size={16} strokeWidth={2.1} />
                </span>
                <input
                  id="login-email"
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
              id="login-password"
              name="password"
              label="Password"
              autoComplete="current-password"
              placeholder="Enter your password"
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

            <div className={styles.linkRow}>
              <Link to="/forgot-password" className={styles.textButton}>
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Log In'}
              {!isSubmitting && <ArrowRight size={16} aria-hidden="true" />}
            </Button>
          </form>

          <p className={styles.footer}>
            New to Krikbuzz Live?{' '}
            <Link to="/signup" state={location.state} className={styles.footerLink}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
