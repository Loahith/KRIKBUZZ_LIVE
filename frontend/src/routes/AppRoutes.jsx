import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { AppLayout } from '../components/layout/AppLayout';
import { AIAssistant } from '../pages/AIAssistant/AIAssistant';
import { AdminLogin } from '../pages/Admin/AdminLogin';
import { AdminPanel } from '../pages/Admin/AdminPanel';
import { ForgotPassword } from '../pages/Auth/ForgotPassword';
import { Login } from '../pages/Auth/Login';
import { Signup } from '../pages/Auth/Signup';
import { FanChat } from '../pages/FanChat/FanChat';
import { Home } from '../pages/Home/Home';
import { Leaderboard } from '../pages/Leaderboard/Leaderboard';
import { LiveMatch } from '../pages/LiveMatch/LiveMatch';
import { NotFound } from '../pages/NotFound/NotFound';
import { Predictions } from '../pages/Predictions/Predictions';
import { Profile } from '../pages/Profile/Profile';
import { Scorecard } from '../pages/Scorecard/Scorecard';
import { Settings } from '../pages/Settings/Settings';

const FAN_ROLES = ['fan', 'moderator', 'admin', 'super_admin'];
const STAFF_ROLES = ['moderator', 'admin', 'super_admin'];

export function AppRoutes() {
  return (
    <Routes>
      {/* Dedicated standalone Admin Portal */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={STAFF_ROLES}>
            <AdminPanel />
          </ProtectedRoute>
        }
      />

      <Route element={<AppLayout />}>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/settings" element={<Settings />} />

        {/* Protected fan & admin routes */}
        <Route
          path="/live-match"
          element={
            <ProtectedRoute allowedRoles={FAN_ROLES}>
              <LiveMatch />
            </ProtectedRoute>
          }
        />
        <Route
          path="/scorecard"
          element={
            <ProtectedRoute allowedRoles={FAN_ROLES}>
              <Scorecard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/predictions"
          element={
            <ProtectedRoute allowedRoles={FAN_ROLES}>
              <Predictions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute allowedRoles={FAN_ROLES}>
              <Leaderboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/fan-chat"
          element={
            <ProtectedRoute allowedRoles={FAN_ROLES}>
              <FanChat />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-assistant"
          element={
            <ProtectedRoute allowedRoles={FAN_ROLES}>
              <AIAssistant />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={FAN_ROLES}>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
