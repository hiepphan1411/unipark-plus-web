import { io, type Socket } from 'socket.io-client';
import { API_BASE_URL, API_ENDPOINTS } from '../constants/api.constants';
import { getAccessToken } from '../utils/token.utils';

// ============================================================
// Hub realtime /ws/reputation (chỉ Bảo vệ/Admin) - 1 kết nối dùng chung, đếm số màn đang nghe
// để tự mở khi màn đầu tiên cần và đóng khi màn cuối cùng rời đi
// ============================================================
export const REPUTATION_HUB_EVENTS = {
  VIOLATION_NEW: 'violation.new',
  COMPLAINT_NEW: 'complaint.new',
  COMPLAINT_UPDATED: 'complaint.updated',
} as const;

export type ReputationHubEvent =
  (typeof REPUTATION_HUB_EVENTS)[keyof typeof REPUTATION_HUB_EVENTS];

type StatusListener = (connected: boolean) => void;

let socket: Socket | null = null;
let refCount = 0;
const statusListeners = new Set<StatusListener>();

function ensureSocket(): Socket {
  if (socket) return socket;
  socket = io(`${API_BASE_URL}${API_ENDPOINTS.reputation.wsNamespace}`, {
    // Hàm để mỗi lần reconnect lấy access token mới nhất sau khi interceptor refresh
    auth: (cb) => cb({ token: getAccessToken() }),
    transports: ['websocket'],
  });
  socket.on('connect', () => statusListeners.forEach((listener) => listener(true)));
  socket.on('disconnect', () => statusListeners.forEach((listener) => listener(false)));
  return socket;
}

export const reputationHub = {
  /** Đăng ký nghe 1 event, trả về hàm hủy - hủy hết thì đóng kết nối */
  subscribe<T>(event: ReputationHubEvent, handler: (payload: T) => void): () => void {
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
