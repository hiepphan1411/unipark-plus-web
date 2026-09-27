import { io, type Socket } from 'socket.io-client';
import { http } from '../data-access/http.service';
import { API_BASE_URL, API_ENDPOINTS } from '../constants/api.constants';
import { getAccessToken } from '../utils/token.utils';
import type {
  SimulateTransferResult,
  TopupRequest,
  WalletTransaction,
  WalletUpdateEvent,
} from '../models/dev-flow.model';

const D = API_ENDPOINTS.devFlow;

// ============================================================
// Trang "Test nạp tiền" (chỉ ADMIN, BE chặn production): tạo yêu cầu nạp cho 1 tài khoản, giả lập
// SePay báo có, và theo dõi ví của tài khoản đó qua /ws/wallet (lệnh wallet:watch).
// ============================================================
export const devWalletFlowService = {
  createTopup: (userId: number, amount: number) =>
    http.post<TopupRequest>(`${D.walletBase}/users/${userId}/topup`, { amount }),

  simulate: (referenceCode: string, payload: { transferAmount?: number; sepayTransactionId?: number }) =>
    http.post<SimulateTransferResult>(`${D.walletBase}/topups/${encodeURIComponent(referenceCode)}/simulate`, payload),

  getTopup: (referenceCode: string) =>
    http.get<WalletTransaction>(`${D.walletBase}/topups/${encodeURIComponent(referenceCode)}`),

  /**
   * Nghe mọi thay đổi ví của `userId` (nạp thật qua app ngân hàng lẫn giả lập). Tự gửi lại lệnh
   * theo dõi mỗi lần nối lại vì room phía server mất theo socket cũ. Gọi hàm trả về để đóng.
   */
  watchWallet(
    userId: number,
    onUpdate: (event: WalletUpdateEvent) => void,
    onStatus: (connected: boolean) => void,
  ): () => void {
    const socket: Socket = io(`${API_BASE_URL}${D.walletWsNamespace}`, {
      auth: (cb) => cb({ token: getAccessToken() }),
      transports: ['websocket'],
    });
    socket.on('connect', () => {
      socket.emit('wallet:watch', { userId }, (ack?: { ok: boolean }) => onStatus(!!ack?.ok));
    });
    socket.on('disconnect', () => onStatus(false));
    socket.on('wallet:update', (event: WalletUpdateEvent) => {
      if (event.userId === userId) onUpdate(event);
    });
    return () => socket.disconnect();
  },
};
