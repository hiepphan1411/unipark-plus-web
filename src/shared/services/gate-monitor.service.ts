import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { http } from '../data-access/http.service';
import { API_BASE_URL, API_ENDPOINTS, GATE_MONITOR_WS_NAMESPACE } from '../constants/api.constants';
import { getAccessToken } from '../utils/token.utils';
import type {
  CardCheckinResponseDto,
  GateEntryAttemptEvent,
  GateExitAttemptEvent,
  ManualCheckinOverridePayload,
  VehicleOwnerLookupResponseDto,
} from '../models/gate-monitor.model';
import type { CheckoutPaymentConfirmedEvent } from '../models/parking-session.model';

interface GateConsoleSocketHandlers {
  onEntryAttempt: (event: GateEntryAttemptEvent) => void;
  onExitAttempt: (event: GateExitAttemptEvent) => void;
  onPaymentConfirmed: (event: CheckoutPaymentConfirmedEvent) => void;
  onConnectionChange: (connected: boolean) => void;
}

function summarizeEntryEvent(event: GateEntryAttemptEvent) {
  return {
    ...event,
    entryImage: event.entryImage
      ? `[data-uri length=${event.entryImage.length}]`
      : null,
  };
}

// ============================================================
// GateConsole - 1 kết nối WebSocket duy nhất tới /ws/gate-monitor cho màn hình gộp
// checkin/checkout (trước đây có 2 kết nối riêng cho entry và cho payment - gộp lại vì cùng
// 1 màn cần cả 4 sự kiện cùng lúc). Xác thực bằng access token qua handshake.auth.token.
// ============================================================
export function connectGateConsoleSocket(handlers: GateConsoleSocketHandlers): Socket {
  const socket = io(`${API_BASE_URL}${GATE_MONITOR_WS_NAMESPACE}`, {
    auth: { token: getAccessToken() },
    transports: ['websocket'],
  });

  const isDev = import.meta.env.DEV;

  socket.on('connect', () => handlers.onConnectionChange(true));
  socket.on('disconnect', () => handlers.onConnectionChange(false));
  socket.on('connect_error', (error) => {
    if (isDev) {
      console.warn('[gate-monitor socket] connect_error', error.message);
    }
  });
  socket.on('gate:entry-attempt', (event: GateEntryAttemptEvent) => {
    if (isDev) {
      console.debug(
        '[gate-monitor socket] gate:entry-attempt',
        summarizeEntryEvent(event)
      );
    }
    handlers.onEntryAttempt(event);
  });
  socket.on('gate:exit-attempt', handlers.onExitAttempt);
  socket.on('checkout:payment-confirmed', handlers.onPaymentConfirmed);

  return socket;
}

export const gateMonitorService = {
  /** GET /vehicle-checkin/vehicles/by-plate/:plate */
  lookupOwnerByPlate: (plate: string) =>
    http.get<VehicleOwnerLookupResponseDto>(
      `${API_ENDPOINTS.vehicleCheckin.vehicleByPlate}/${encodeURIComponent(plate)}`
    ),

  /** POST /vehicle-checkin/checkin/manual-override */
  manualCheckinOverride: (payload: ManualCheckinOverridePayload) =>
    http.post<CardCheckinResponseDto>(
      API_ENDPOINTS.vehicleCheckin.checkinManualOverride,
      payload
    ),
};
