import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientMessage, RoomStateView, ServerMessage } from '../../shared/types';

const SESSION_KEY = 'pilipili_session_token';
const ROOM_KEY = 'pilipili_last_room';
const NAME_KEY = 'pilipili_player_name';

function getOrCreateToken(): string {
  try {
    let tok = localStorage.getItem(SESSION_KEY);
    if (!tok) {
      tok = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(SESSION_KEY, tok);
    }
    return tok;
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getSavedPlayerName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    // ignore storage errors
  }
}

export function usePiliSocket() {
  const [state, setState] = useState<RoomStateView | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const shouldReconnectRef = useRef(true);
  const tokenRef = useRef<string>(getOrCreateToken());

  const clearError = useCallback(() => setError(null), []);

  const send = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    } else {
      setError('Connexion au serveur en cours… veuillez réessayer.');
    }
  }, []);

  const syncRoomUrl = useCallback((code: string | null) => {
    try {
      const url = new URL(window.location.href);
      if (code) {
        url.searchParams.set('room', code);
        localStorage.setItem(ROOM_KEY, code);
      } else {
        url.searchParams.delete('room');
        localStorage.removeItem(ROOM_KEY);
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore URL update issues
    }
  }, []);

  useEffect(() => {
    shouldReconnectRef.current = true;

    function connect() {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        setError(null);

        // Attempt auto-rejoin if URL or storage has a recent room
        try {
          const urlCode = new URLSearchParams(window.location.search).get('room');
          const savedRoom = urlCode || localStorage.getItem(ROOM_KEY);
          if (savedRoom && savedRoom.length >= 4 && !urlCode) {
            ws.send(
              JSON.stringify({
                type: 'room:rejoin',
                code: savedRoom.toUpperCase(),
                sessionToken: tokenRef.current,
              } satisfies ClientMessage),
            );
          } else if (urlCode && savedRoom) {
            // Try rejoin silently; if user hasn't joined this room yet, error clears cleanly
            const lastRoom = localStorage.getItem(ROOM_KEY);
            if (lastRoom && lastRoom.toUpperCase() === urlCode.toUpperCase()) {
              ws.send(
                JSON.stringify({
                  type: 'room:rejoin',
                  code: urlCode.toUpperCase(),
                  sessionToken: tokenRef.current,
                } satisfies ClientMessage),
              );
            }
          }
        } catch {
          // ignore
        }

        if (pingTimer.current) clearInterval(pingTimer.current);
        pingTimer.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' } satisfies ClientMessage));
          }
        }, 25000);
      };

      ws.onmessage = (evt) => {
        let msg: ServerMessage;
        try {
          msg = JSON.parse(String(evt.data)) as ServerMessage;
        } catch {
          return;
        }

        if (msg.type === 'room:state') {
          setJoining(false);
          setState(msg.state);
          syncRoomUrl(msg.state.code);
        } else if (msg.type === 'room:left') {
          setJoining(false);
          setState(null);
          syncRoomUrl(null);
        } else if (msg.type === 'room:error') {
          setJoining(false);
          // Silence rejoin-expired noise when landing on fresh URL
          if (
            msg.message !== 'Salle expirée ou introuvable.' &&
            msg.message !== 'Session introuvable dans cette salle.'
          ) {
            setError(msg.message);
          } else {
            try {
              localStorage.removeItem(ROOM_KEY);
            } catch {
              // ignore
            }
          }
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (pingTimer.current) clearInterval(pingTimer.current);
        if (shouldReconnectRef.current) {
          reconnectTimer.current = setTimeout(connect, 1800);
        }
      };

      ws.onerror = () => {
        // close handler handles retry
      };
    }

    connect();

    return () => {
      shouldReconnectRef.current = false;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (pingTimer.current) clearInterval(pingTimer.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [syncRoomUrl]);

  const createRoom = useCallback(
    (name: string) => {
      savePlayerName(name);
      setJoining(true);
      setError(null);
      send({ type: 'room:create', name, sessionToken: tokenRef.current });
    },
    [send],
  );

  const joinRoom = useCallback(
    (code: string, name: string) => {
      savePlayerName(name);
      setJoining(true);
      setError(null);
      send({
        type: 'room:join',
        code: code.trim().toUpperCase(),
        name,
        sessionToken: tokenRef.current,
      });
    },
    [send],
  );

  const leaveRoom = useCallback(() => {
    send({ type: 'room:leave' });
    setState(null);
    syncRoomUrl(null);
  }, [send, syncRoomUrl]);

  return {
    state,
    connected,
    error,
    joining,
    clearError,
    send,
    createRoom,
    joinRoom,
    leaveRoom,
  };
}
