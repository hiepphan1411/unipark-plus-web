import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  FaceAccessLogEntry,
  FaceAccessReason,
  FaceAccessSource,
  GuestCashPaymentResult,
  GuestPaymentHint,
  WalkInConfig,
  WalkInDirection,
} from '../models/walk-in.model';

const W = API_ENDPOINTS.walkIn;

export const walkInService = {
  getConfig: () => http.get<WalkInConfig>(W.config),
  start: (direction: WalkInDirection) => http.post<{ runId: string }>(W.start(direction)),
  cancel: (direction: WalkInDirection) => http.post<void>(W.cancel(direction)),
  confirmCash: (sessionId: string | number) => http.post<GuestCashPaymentResult>(W.cash(sessionId)),
  getPaymentHint: (plate: string) => http.get<GuestPaymentHint>(W.paymentHint, { params: { plate } }),
  recordFaceAccess: (body: {
    source?: FaceAccessSource;
    runId?: string;
    sessionId?: string;
    direction: WalkInDirection;
    reason: FaceAccessReason;
  }) => http.post<{ viewedAt: string }>(W.faceAccess, body),
  listFaceAccess: () => http.get<FaceAccessLogEntry[]>(W.faceAccess),
};
