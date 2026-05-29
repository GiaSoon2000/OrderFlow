import { io, type Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

let socket: Socket | null = null;

function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: true,
    });
  }
  return socket;
}

/**
 * Subscribe to live order changes for a restaurant.
 * Calls `onChange` whenever an order is created/updated for that restaurant,
 * and once immediately on (re)connect so the caller can sync after any gap.
 * Returns an unsubscribe function.
 */
export function subscribeToOrders(restaurantId: string, onChange: () => void): () => void {
  const s = getSocket();

  const join = () => s.emit('join', restaurantId);

  // Join now (if already connected) and on every (re)connect.
  if (s.connected) join();
  s.on('connect', join);
  // Resync after a reconnect in case events were missed while offline.
  s.on('connect', onChange);
  s.on('orders:changed', onChange);

  return () => {
    s.emit('leave', restaurantId);
    s.off('connect', join);
    s.off('connect', onChange);
    s.off('orders:changed', onChange);
  };
}
