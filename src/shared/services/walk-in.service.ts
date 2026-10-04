import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { http } from '../data-access/http.service';
import { API_BASE_URL, API_ENDPOINTS, GATE_MONITOR_WS_NAMESPACE } from '../constants/api.constants';
import { getAccessToken } from '../utils/token.utils';
import type { GateBarrierClosedEvent } from '../models/gate-monitor.model';
import type { CheckoutPaymentConfirmedEvent } from '../models/parking-session.model';
import type {
  WalkInConfig,
  WalkInDetection,
  WalkInDirection,
  WalkInFlowEvent,
  WalkInResult,
} from '../models/walk-in.model';

const W = API_ENDPOINTS.walkIn;

interface WalkInSocketHandlers {
  onFlowEvent: (event: WalkInFlowEvent) => void;
  onResult: (result: WalkInResult) => void;
  onDetection: (detection: WalkInDetection) => void;
  onPaymentConfirmed: (event: CheckoutPaymentConfirmedEvent) => void;
  onBarrierClosed: (event: GateBarrierClosedEvent) => void;
  onConnectionChange: (connected: boolean) => void;
}

// ============================================================
// Khách vãng lai - REST chạy/huỷ lượt + WebSocket /ws/gate-monitor (dùng chung namespace với màn
// giám sát cổng, chỉ nghe nhóm sự kiện walkin:* + thanh toán/barrier để nối tiếp lượt ra).
// ============================================================
export function connectWalkInSocket(handlers: WalkInSocketHandlers): Socket {
  const socket = io(`${API_BASE_URL}${GATE_MONITOR_WS_NAMESPACE}`, {
    auth: { token: getAccessToken() },
    transports: ['websocket'],
  });

  socket.on('connect', () => handlers.onConnectionChange(true));
  socket.on('disconnect', () => handlers.onConnectionChange(false));
  socket.on('walkin:flow-event', handlers.onFlowEvent);
  socket.on('walkin:result', handlers.onResult);
  socket.on('walkin:detection', handlers.onDetection);
  socket.on('checkout:payment-confirmed', handlers.onPaymentConfirmed);
  socket.on('gate:barrier-closed', handlers.onBarrierClosed);

  return socket;
}

export const walkInService = {
  getConfig: () => http.get<WalkInConfig>(W.config),
  setDetection: (enabled: boolean) => http.put<WalkInDetection>(W.detection, { enabled }),
  start: (direction: WalkInDirection) => http.post<{ runId: string }>(W.start(direction)),
  cancel: (direction: WalkInDirection) => http.post<void>(W.cancel(direction)),
};
