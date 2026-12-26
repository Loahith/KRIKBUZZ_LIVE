import { getStoredToken } from './authService';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function adminRequest(path, { method = 'GET', body } = {}) {
  const token = getStoredToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.message || `Admin request failed (${res.status}).`);
    err.status = res.status;
    throw err;
  }

  return data;
}

export const getAdminOverview = () => adminRequest('/api/admin/overview');
export const getAdminUsers = (params = '') =>
  adminRequest(`/api/admin/users${params ? `?${params}` : ''}`);
export const updateAdminUserStatus = (id, status) =>
  adminRequest(`/api/admin/users/${id}/status`, { method: 'PATCH', body: { status } });
export const updateAdminUserRole = (id, role) =>
  adminRequest(`/api/admin/users/${id}/role`, { method: 'PATCH', body: { role } });
export const updateAdminChatRestriction = (id, chatRestricted) =>
  adminRequest(`/api/admin/users/${id}/chat-restriction`, {
    method: 'PATCH',
    body: { chatRestricted },
  });
export const deleteAdminUser = (id) =>
  adminRequest(`/api/admin/users/${id}`, { method: 'DELETE' });

export const getAdminMatches = () => adminRequest('/api/admin/matches');
export const controlAdminMatch = (id, action) =>
  adminRequest(`/api/admin/matches/${id}/control`, { method: 'POST', body: { action } });
export const getAdminMatchBalls = (id = 'demo', limit = 40) =>
  adminRequest(`/api/admin/matches/${id}/balls?limit=${limit}`);
export const getAdminTeams = () => adminRequest('/api/admin/teams');
export const getAdminAiStatus = () => adminRequest('/api/admin/ai-status');

export const getAdminChat = (params = '') =>
  adminRequest(`/api/admin/chat${params ? `?${params}` : ''}`);
export const removeAdminChatMessage = (messageId) =>
  adminRequest(`/api/admin/chat/${messageId}`, { method: 'DELETE' });

export const getAdminPredictions = () => adminRequest('/api/admin/predictions');
export const getAdminReports = () => adminRequest('/api/admin/reports');
export const updateAdminReport = (id, body) =>
  adminRequest(`/api/admin/reports/${id}`, { method: 'PATCH', body });

export const sendAdminAnnouncement = (message) =>
  adminRequest('/api/admin/announcements', { method: 'POST', body: { message } });
export const getAdminAuditLogs = () => adminRequest('/api/admin/audit-logs');
export const getAdminSettings = () => adminRequest('/api/admin/settings');
export const updateAdminSettings = (patch) =>
  adminRequest('/api/admin/settings', { method: 'PUT', body: patch });
