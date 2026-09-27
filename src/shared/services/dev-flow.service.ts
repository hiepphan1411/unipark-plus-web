import { io, type Socket } from 'socket.io-client';
import { http } from '../data-access/http.service';
import { API_BASE_URL, API_ENDPOINTS } from '../constants/api.constants';
import { getAccessToken } from '../utils/token.utils';
import type {
  DevAccountOverview,
  DevCheckinResult,
  DevCheckoutResult,
  DevFlowEvent,
} from '../models/dev-flow.model';

const D = API_ENDPOINTS.devFlow;

// AI + trừ ví + ghi điểm có thể lâu hơn timeout mặc định của http
const RUN_TIMEOUT_MS = 90_000;

function runForm(fields: Record<string, string | undefined>, image: File): FormData {
  const form = new FormData();
  form.append('image', image);
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== '') form.append(key, value);
  }
  return form;
}

// ============================================================
// Trang "Test luồng gửi xe" (chỉ ADMIN) - REST chạy luồng + WebSocket /ws/dev-flow nhận tiến
// trình từng bước ngay lúc BE đang xử lý (lọc theo runId do client tự sinh).
// ============================================================
export const devFlowService = {
  overview: (userId: number) => http.get<DevAccountOverview>(`${D.base}/users/${userId}`),

  /** Bảng giá đang áp dụng (dòng đầu) - để xem trước phí lượt/phạt qua đêm trước khi chạy. */
  pricingRules: () =>
    http.get<{ basePrice: string | number; overnightPenalty: string | number }[]>('/config/pricing-rules'),

  setWallet: (userId: number, balance: number) =>
    http.put<{ balance: string }>(`${D.base}/users/${userId}/wallet`, { balance }),

  checkin: (params: { userId: number; runId: string; entryTime?: string; image: File }) =>
    http.post<DevCheckinResult>(
      `${D.base}/checkin`,
      runForm({ userId: String(params.userId), runId: params.runId, entryTime: params.entryTime }, params.image),
      // Bỏ Content-Type mặc định (json) để trình duyệt tự đặt multipart + boundary
      { timeout: RUN_TIMEOUT_MS, headers: { "Content-Type": undefined } },
    ),

  checkout: (params: { userId: number; runId: string; exitTime: string; image: File }) =>
    http.post<DevCheckoutResult>(
      `${D.base}/checkout`,
      runForm({ userId: String(params.userId), runId: params.runId, exitTime: params.exitTime }, params.image),
      // Bỏ Content-Type mặc định (json) để trình duyệt tự đặt multipart + boundary
      { timeout: RUN_TIMEOUT_MS, headers: { "Content-Type": undefined } },
    ),

  /** Mở kết nối nhận tiến trình; gọi hàm trả về để đóng. */
  connect(onEvent: (event: DevFlowEvent) => void, onStatus: (connected: boolean) => void): () => void {
    const socket: Socket = io(`${API_BASE_URL}${D.wsNamespace}`, {
      auth: (cb) => cb({ token: getAccessToken() }),
      transports: ['websocket'],
    });
    socket.on('dev-flow:event', onEvent);
    socket.on('connect', () => onStatus(true));
    socket.on('disconnect', () => onStatus(false));
    return () => socket.disconnect();
  },
};

export function newRunId(): string {
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
