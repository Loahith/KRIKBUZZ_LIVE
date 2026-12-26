import { useEffect, useRef, useState } from 'react';
import {
  CONNECTION_STATES,
  createMatchWebSocketClient,
} from '../services/websocketService';

/**
 * React hook managing a single reusable WebSocket connection for `matchId`.
 */
export function useMatchWebSocket({ matchId, getSince, onMessage }) {
  const [status, setStatus] = useState(CONNECTION_STATES.CONNECTING);
  const getSinceRef = useRef(getSince);
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    getSinceRef.current = getSince;
    onMessageRef.current = onMessage;
  }, [getSince, onMessage]);

  useEffect(() => {
    if (!matchId) {
      setStatus(CONNECTION_STATES.DISCONNECTED);
      return undefined;
    }

    const client = createMatchWebSocketClient({
      matchId,
      getSince: () => getSinceRef.current?.() ?? 0,
      onMessage: (message) => onMessageRef.current?.(message),
      onStatusChange: (nextStatus) => setStatus(nextStatus),
    });

    return () => {
      client.disconnect();
    };
  }, [matchId]);

  return status;
}
