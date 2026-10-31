import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { http } from '../data-access/http.service';
import { API_BASE_URL, API_ENDPOINTS, GATE_MONITOR_WS_NAMESPACE } from '../constants/api.constants';
import { getAccessToken } from '../utils/token.utils';
import type {
  ActiveParkingSession,
  CardCheckinResponseDto,
  GateBarrierClosedEvent,
  GateEntryAttemptEvent,
  GateExitAttemptEvent,
  GateFlowEvent,
  ManualCheckinOverridePayload,
  ParkingSlotStatus,
  ManualOverridePressedEvent,
  VehicleOwnerLookupResponseDto,
} from '../models/gate-monitor.model';
import type { CheckoutPaymentConfirmedEvent } from '../models/parking-session.model';

interface GateConsoleSocketHandlers {
  onEntryAttempt: (event: GateEntryAttemptEvent) => void;
  onExitAttempt: (event: GateExitAttemptEvent) => void;
  onOverridePressed: (event: ManualOverridePressedEvent) => void;
  onPaymentConfirmed: (event: CheckoutPaymentConfirmedEvent) => void;
  onFlowEvent: (event: GateFlowEvent) => void;
  onBarrierClosed: (event: GateBarrierClosedEvent) => void;
  onSlots: (status: ParkingSlotStatus) => void;
  onConnectionChange: (connected: boolean) => void;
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

  socket.on('connect', () => handlers.onConnectionChange(true));
  socket.on('disconnect', () => handlers.onConnectionChange(false));
  socket.on('gate:entry-attempt', handlers.onEntryAttempt);
  socket.on('gate:exit-attempt', handlers.onExitAttempt);
  socket.on('gate:manual-override-pressed', handlers.onOverridePressed);
  socket.on('checkout:payment-confirmed', handlers.onPaymentConfirmed);
  socket.on('gate:flow-event', handlers.onFlowEvent);
  socket.on('gate:barrier-closed', handlers.onBarrierClosed);
  socket.on('gate:slots', handlers.onSlots);

  return socket;
}

export const gateMonitorService = {
  /** GET /vehicle-checkin/slots */
  getSlots: () => http.get<ParkingSlotStatus>(API_ENDPOINTS.vehicleCheckin.slots),

  /** GET /vehicle-checkin/parking-sessions/active */
  getActiveSessions: () => http.get<ActiveParkingSession[]>(API_ENDPOINTS.vehicleCheckin.activeSessions),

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
