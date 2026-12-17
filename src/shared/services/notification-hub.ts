import { io, type Socket } from 'socket.io-client';
import { API_BASE_URL, API_ENDPOINTS } from '../constants/api.constants';
import { getAccessToken } from '../utils/token.utils';

/** Sự kiện `notification:new` của NotificationGateway (core). */
export interface ServerNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, string> | null;
  isRead: boolean;
  createdAt: string;
}

type Listener = (notification: ServerNotification) => void;

let socket: Socket | null = null;
const listeners = new Set<Listener>();

function ensureSocket(): Socket {
  if (socket) return socket;
  socket = io(`${API_BASE_URL}${API_ENDPOINTS.notification.wsNamespace}`, {
    // Hàm để mỗi lần nối lại lấy access token mới nhất sau khi interceptor refresh
    auth: (cb) => cb({ token: getAccessToken() }),
    transports: ['websocket'],
  });
  socket.on('notification:new', (event: { notification: ServerNotification }) =>
    listeners.forEach((listener) => listener(event.notification))
  );
  return socket;
}

/** Một kết nối dùng chung cho cả web; nghe hết thì đóng. */
export const notificationHub = {
  subscribe(listener: Listener): () => void {
    ensureSocket();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        socket?.disconnect();
        socket = null;
      }
    };
  },
};

/** id `live-...` = chỉ để làm mới màn hình (core NotificationDelivery.LIVE), không phải cảnh báo. */
export function isLiveOnly(notification: ServerNotification): boolean {
  return notification.id.startsWith('live-');
}
