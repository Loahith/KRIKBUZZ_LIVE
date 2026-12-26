import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

/**
 * Guards routes requiring authentication and optional role authorization.
 * Redirects unauthenticated users to /login while preserving the intended path.
 */
export function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <Card padding="lg" aria-busy="true">
        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
          Checking session...
        </p>
      </Card>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return (
      <Card
        padding="lg"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 'var(--space-3)',
        }}
      >
        <ShieldAlert size={28} color="var(--color-primary)" aria-hidden="true" />
        <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 800 }}>
          Access restricted
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
          Your account role (<strong>{user?.role}</strong>) does not have
          permission to view this page.
        </p>
        <Button to="/" variant="secondary" size="sm">
          Back to Home
        </Button>
      </Card>
    );
  }

  return children;
}
