import { useState } from 'react';
import { Lock, Mail, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import styles from './AdminPanel.module.css';

const STAFF_ROLES = ['moderator', 'admin', 'super_admin'];

export function AdminLogin() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login({ email: email.trim(), password });
      const role = result?.user?.role || result?.role;
      if (!STAFF_ROLES.includes(role)) {
        logout();
        setError('Access denied. This portal is strictly for authorized Admin / Moderator accounts.');
        return;
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid admin credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.loginShell}>
      <div className={styles.loginCard}>
        <div className={styles.loginBadge}>
          <ShieldCheck size={15} aria-hidden="true" />
          ADMIN COMMAND CENTRE
        </div>
        <h1 className={styles.loginTitle}>Krikbuzz Live Admin</h1>
        <p className={styles.loginSub}>
          Authorized staff only. All admin actions are logged to the immutable audit trail.
        </p>

        {error && (
          <div className={styles.loginError} role="alert">
            <ShieldAlert size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.loginForm}>
          <label className={styles.loginLabel}>
            <span>Admin Email</span>
            <div className={styles.loginInputWrap}>
              <Mail size={16} aria-hidden="true" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@krikbuzzlive.demo"
              />
            </div>
          </label>

          <label className={styles.loginLabel}>
            <span>Password</span>
            <div className={styles.loginInputWrap}>
              <Lock size={16} aria-hidden="true" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
              />
            </div>
          </label>

          <button type="submit" className={styles.loginSubmit} disabled={loading}>
            {loading ? 'Verifying…' : 'Sign In to Admin Panel'}
          </button>
        </form>

        <Link to="/" className={styles.backHomeLink}>
          ← Back to Krikbuzz Live
        </Link>
      </div>
    </div>
  );
}
