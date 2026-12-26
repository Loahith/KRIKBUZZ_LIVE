const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}.`
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

export function getPredictionStatus(matchId, token) {
  return apiRequest(`/api/matches/${encodeURIComponent(matchId)}/predictions/status`, {
    token,
  });
}

export function getMyPredictions(matchId, token) {
  return apiRequest(`/api/matches/${encodeURIComponent(matchId)}/predictions/me`, {
    token,
  });
}

export function submitPrediction({ matchId, innings, over, bucket, token }) {
  return apiRequest(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
    method: 'POST',
    body: { innings, over, bucket },
    token,
  });
}

export function getPredictionAggregates(matchId, innings, over) {
  const params = new URLSearchParams();
  if (innings !== undefined && innings !== null) params.set('innings', String(innings));
  if (over !== undefined && over !== null) params.set('over', String(over));
  const qs = params.toString() ? `?${params.toString()}` : '';
  return apiRequest(`/api/matches/${encodeURIComponent(matchId)}/predictions${qs}`);
}

export function getLeaderboard(matchId) {
  return apiRequest(`/api/matches/${encodeURIComponent(matchId)}/leaderboard`);
}
