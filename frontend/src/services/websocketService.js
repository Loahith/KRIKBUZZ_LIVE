export const CONNECTION_STATES = {
  CONNECTED: 'CONNECTED',
  CONNECTING: 'CONNECTING',
  RECONNECTING: 'RECONNECTING',
  DISCONNECTED: 'DISCONNECTED',
};

const INITIAL_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 30000;
const HEARTBEAT_PING_MS = 20000;

function resolveWebSocketUrl(matchId, since) {
  const configured = import.meta.env.VITE_WS_URL;
  if (configured) {
    const base = configured.replace(/\/$/, '').replace(/\/ws$/, '');
    return `${base}/ws?matchId=${encodeURIComponent(matchId)}&since=${encodeURIComponent(since)}`;
  }

  // Fallback: derive wss:// / ws:// directly from VITE_API_BASE_URL when VITE_WS_URL is unset.
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  if (apiBase) {
    const wsBase = apiBase
      .replace(/\/$/, '')
      .replace(/^https:\/\//i, 'wss://')
      .replace(/^http:\/\//i, 'ws://');
    return `${wsBase}/ws?matchId=${encodeURIComponent(matchId)}&since=${encodeURIComponent(since)}`;
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws?matchId=${encodeURIComponent(matchId)}&since=${encodeURIComponent(since)}`;
}

/**
 * Reusable WebSocket subscription manager with:
 * - Exponential backoff reconnection (capped at 30s)
 * - Automatic resume from latest processed sequence number
 * - Ping/pong heartbeat keepalive
 * - Clean teardown with zero dangling sockets or timers
 */
export function createMatchWebSocketClient({
  matchId,
  getSince,
  onMessage,
  onStatusChange,
}) {
  let socket = null;
  let reconnectTimer = null;
  let heartbeatTimer = null;
  let retryDelay = INITIAL_RETRY_DELAY_MS;
  let hasConnectedOnce = false;
  let isDisposed = false;

  function setStatus(nextStatus) {
    if (!isDisposed && typeof onStatusChange === 'function') {
      onStatusChange(nextStatus);
    }
  }

  function clearTimers() {
    if (reconnectTimer) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (heartbeatTimer) {
      window.clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function scheduleReconnect() {
    if (isDisposed || reconnectTimer) {
      return;
    }
    setStatus(CONNECTION_STATES.RECONNECTING);
    const delay = retryDelay;
    retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY_MS);
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, delay);
  }

  function connect() {
    if (isDisposed) {
      return;
    }
    if (
      socket &&
      (socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const since = Math.max(0, Number(getSince?.()) || 0);
    setStatus(
      hasConnectedOnce
        ? CONNECTION_STATES.RECONNECTING
        : CONNECTION_STATES.CONNECTING
    );

    try {
      socket = new WebSocket(resolveWebSocketUrl(matchId, since));
    } catch {
      scheduleReconnect();
      return;
    }

    socket.onopen = () => {
      hasConnectedOnce = true;
      retryDelay = INITIAL_RETRY_DELAY_MS; // Reset backoff after successful connect
      setStatus(CONNECTION_STATES.CONNECTED);

      if (heartbeatTimer) {
        window.clearInterval(heartbeatTimer);
      }
      heartbeatTimer = window.setInterval(() => {
        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'ping' }));
        }
      }, HEARTBEAT_PING_MS);
    };

    socket.onmessage = (event) => {
      let message;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      if (typeof onMessage === 'function') {
        onMessage(message);
      }
    };

    socket.onerror = () => {
      // onclose fires right after onerror and triggers reconnection cleanly.
    };

    socket.onclose = () => {
      if (heartbeatTimer) {
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      socket = null;
      if (isDisposed) {
        setStatus(CONNECTION_STATES.DISCONNECTED);
        return;
      }
      scheduleReconnect();
    };
  }

  function disconnect() {
    isDisposed = true;
    clearTimers();
    if (socket) {
      socket.onclose = null;
      socket.close(1000, 'Client disconnected');
      socket = null;
    }
    setStatus(CONNECTION_STATES.DISCONNECTED);
  }

  connect();

  return { disconnect };
}
