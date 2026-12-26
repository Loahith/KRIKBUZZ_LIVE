const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'krikbuzz-auth-token';

/**
 * Token storage uses sessionStorage so the JWT clears when the browser session ends.
 * Passwords are NEVER stored in browser storage.
 */
export function getStoredToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }
}

export function clearStoredToken() {
  setStoredToken(null);
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      'Unable to reach the authentication server. Make sure the backend API is running.'
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message || `Request failed with status ${response.status}.`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export function signupRequest({ name, email, password }) {
  return request('/api/auth/signup', {
    method: 'POST',
    body: { name, email, password },
  });
}

export function loginRequest({ email, password }) {
  return request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function getMeRequest(token) {
  return request('/api/auth/me', {
    method: 'GET',
    token,
  });
}

export function requestSignupOtpRequest({ name, email, password }) {
  return request('/api/auth/signup/request-otp', {
    method: 'POST',
    body: { name, email, password },
  });
}

export function verifySignupOtpRequest({ email, otp }) {
  return request('/api/auth/signup/verify-otp', {
    method: 'POST',
    body: { email, otp },
  });
}

export function requestForgotPasswordOtpRequest({ email }) {
  return request('/api/auth/forgot-password/request-otp', {
    method: 'POST',
    body: { email },
  });
}

export function resetPasswordWithOtpRequest({ email, otp, newPassword }) {
  return request('/api/auth/forgot-password/reset', {
    method: 'POST',
    body: { email, otp, newPassword },
  });
}
