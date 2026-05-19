import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/stores/authStore';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(import.meta.env.VITE_SOCKET_URL || '/', {
      autoConnect: false,
      withCredentials: true,
    });
  }
  return socket;
}

export function useSocket(events?: Record<string, (...args: unknown[]) => void>) {
  const socketRef = useRef<Socket>(getSocket());
  const token = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    const s = socketRef.current;
    if (token && !s.connected) {
      s.auth = { token };
      s.connect();
    }
    return () => {
      if (s.connected) s.disconnect();
    };
  }, [token]);

  useEffect(() => {
    const s = socketRef.current;
    if (!events) return;
    Object.entries(events).forEach(([event, handler]) => {
      s.on(event, handler);
    });
    return () => {
      Object.entries(events).forEach(([event, handler]) => {
        s.off(event, handler);
      });
    };
  }, [events]);

  return socketRef.current;
}
