import { io, type Socket } from 'socket.io-client';
import { API_BASE_URL, API_ENDPOINTS } from '../constants/api.constants';
import { getAccessToken } from '../utils/token.utils';

// ============================================================
// Hub realtime /ws/parking-monitor (Bảo vệ/Admin) - giống reputation-hub: 1 kết nối dùng chung,
// mở khi màn đầu tiên nghe và đóng khi màn cuối cùng rời đi
// ============================================================
export const PARKING_HUB_EVENTS = {
  ZONE_SNAPSHOT: 'zone.snapshot',
  VIOLATION_UPDATED: 'violation.updated',
  ZONE_ALERT: 'zone.alert',
} as const;

export type ParkingHubEvent = (typeof PARKING_HUB_EVENTS)[keyof typeof PARKING_HUB_EVENTS];

type StatusListener = (connected: boolean) => void;

let socket: Socket | null = null;
let refCount = 0;
const statusListeners = new Set<StatusListener>();

function ensureSocket(): Socket {
  if (socket) return socket;
  socket = io(`${API_BASE_URL}${API_ENDPOINTS.parkingMonitor.wsNamespace}`, {
    auth: (cb) => cb({ token: getAccessToken() }),
    transports: ['websocket'],
  });
  socket.on('connect', () => statusListeners.forEach((listener) => listener(true)));
  socket.on('disconnect', () => statusListeners.forEach((listener) => listener(false)));
  return socket;
}

export const parkingMonitorHub = {
  subscribe<T>(event: ParkingHubEvent, handler: (payload: T) => void): () => void {
    const current = ensureSocket();
    refCount++;
    current.on(event, handler);
    return () => {
      current.off(event, handler);
      refCount--;
      if (refCount === 0) {
        current.disconnect();
        socket = null;
      }
    };
  },

  onStatus(listener: StatusListener): () => void {
    statusListeners.add(listener);
    listener(socket?.connected ?? false);
    return () => statusListeners.delete(listener);
  },
};
