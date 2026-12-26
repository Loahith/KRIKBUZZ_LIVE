import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  clearStoredToken,
  getMeRequest,
  getStoredToken,
  loginRequest,
  requestSignupOtpRequest,
  setStoredToken,
  signupRequest,
  verifySignupOtpRequest,
} from '../services/authService';
import { AuthContext } from './authContextObject';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()));

  // Restore current user session when a stored JWT exists.
  useEffect(() => {
    let isCancelled = false;

    async function restoreSession() {
      const savedToken = getStoredToken();
      if (!savedToken) {
        if (!isCancelled) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const data = await getMeRequest(savedToken);
        if (!isCancelled) {
          setToken(savedToken);
          setUser(data.user);
        }
      } catch {
        clearStoredToken();
        if (!isCancelled) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      isCancelled = true;
    };
  }, []);

  const signup = useCallback(async ({ name, email, password }) => {
    const data = await signupRequest({ name, email, password });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const requestSignupOtp = useCallback(({ name, email, password }) => {
    return requestSignupOtpRequest({ name, email, password });
  }, []);

  const verifySignupOtp = useCallback(async ({ email, otp }) => {
    const data = await verifySignupOtpRequest({ email, otp });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginRequest({ email, password });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      isAdmin: user?.role === 'admin',
      signup,
      requestSignupOtp,
      verifySignupOtp,
      login,
      logout,
    }),
    [user, token, isLoading, signup, requestSignupOtp, verifySignupOtp, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
