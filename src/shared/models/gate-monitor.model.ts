import type { GateOverrideContext } from './gate-audit.model';
import type { RfidCardOwnerInfo } from './rfid-card.model';
import type { DevFlowEvent } from './dev-flow.model';
import type {
  CheckoutPaymentMethod,
  ParkingSessionResponseDto,
} from './parking-session.model';

export type GateEntryAttemptOutcome =
  | 'MATCHED'
  | 'AI_LOW_CONFIDENCE'
  | 'PLATE_MISMATCH'
  // Chủ thẻ đang có xe khác chưa ra khỏi bãi - BE từ chối, màn giám sát bật popup cảnh báo.
  | 'ALREADY_PARKED'
  | 'LOW_REPUTATION'
  | 'ACCOUNT_INVALID'
  | 'LOT_FULL';

export interface GateEntryAttemptSessionInfo {
  id: string | number;
  entryPlate: string;
  entryTime: string;
}

// Sự kiện 'gate:entry-attempt' - bắn mỗi khi có 1 lượt quét thẻ RFID được xử lý xong
// (dù thành công hay AI thất bại), hoặc khi bảo vệ bấm nút "Khẩn cấp" trên web.
// cardUid = null khi lượt đến từ nút emergency-scan tại cổng (không quẹt thẻ).
export interface GateEntryAttemptEvent {
  cardUid: string | null;
  outcome: GateEntryAttemptOutcome;
  attemptCount: number;
  detectedPlate: string | null;
  entryImage: string | null;
  requiresEmergency: boolean;
  cardOwner: RfidCardOwnerInfo | null;
  session?: GateEntryAttemptSessionInfo;
  /** Chỉ có khi outcome = ALREADY_PARKED: phiên đang mở khiến lượt vào này bị chặn. */
  activeSession?: GateEntryAttemptSessionInfo;
  /** CARD = chính thẻ này còn phiên chưa đóng (kể cả của chủ thẻ trước); ACCOUNT = tài khoản đang có xe. */
  blockedBy?: 'CARD' | 'ACCOUNT';
  /** Khi AI thất bại: các biển đã đăng ký của chủ thẻ để bảo vệ chọn nhanh. */
  candidatePlates?: string[];
}

export type GateExitAttemptOutcome =
  | 'PLATE_DETECTED'
  | 'MATCHED'
  | 'AI_LOW_CONFIDENCE'
  | 'PLATE_MISMATCH'
  // Emergency scan đọc được biển nhưng không có phiên nào đang gửi khớp biển đó
  | 'SESSION_NOT_FOUND'
  | 'LOW_REPUTATION'
  | 'ACCOUNT_INVALID'
  // Xe đang có báo mất chưa kết luận - cổng ra từ chối, bảo vệ phải tới
  | 'VEHICLE_HELD';

/** Breakdown phí gốc từ PricingService trước khi áp gói/ví/QR (BE CheckoutChargeDto). */
export interface CheckoutCharge {
  baseFee: number;
  overnightPenalty: number;
  isOvernight: boolean;
  total: number;
}

export interface GateExitAttemptSessionInfo {
  id: string | number;
  exitPlate: string;
  exitTime: string;
  feeToBePaid: number | null;
  paymentMethod: CheckoutPaymentMethod;
  paymentTransactionId?: number;
  durationMinutes?: number;
  qrCode?: string;
  referenceCode?: string;
  entryTime: string;
  coveredByPackage?: boolean;
  charge?: CheckoutCharge;
  reputationDiscount?: number;
  reputationPenalty?: { points: number; pointsBefore: number; pointsAfter: number } | null;
}

// Sự kiện 'gate:exit-attempt' - mô phỏng gate:entry-attempt nhưng cho chiều ra (quẹt thẻ ở
// đầu đọc cổng ra, hoặc submit thủ công kèm cardUid ở cột phải màn hình gộp).
export interface GateExitAttemptEvent {
  cardUid: string | null;
  outcome: GateExitAttemptOutcome;
  attemptCount: number;
  detectedPlate: string | null;
  exitImage: string | null;
  /** Có khi lượt đến từ emergency scan - gửi kèm khi xác nhận check-out tay để BE gắn đúng ảnh. */
  exitScanId?: string;
  /** Mã vụ báo mất (BM-xxxx), chỉ có khi outcome = VEHICLE_HELD */
  lostReportCode?: string;
  requiresEmergency: boolean;
  cardOwner: RfidCardOwnerInfo | null;
  session?: GateExitAttemptSessionInfo;
  /** Khi AI thất bại: biển lúc vào của phiên đang mở để bảo vệ chọn nhanh. */
  candidatePlates?: string[];
}

// Sự kiện 'gate:manual-override-pressed' - bắn khi bảo vệ bấm nút khẩn cấp VẬT LÝ tại cổng
// (không phải qua nút "Khẩn cấp" trên chính màn này).
export interface ManualOverridePressedEvent {
  gate: string;
  reason: string | null;
}

export interface VehicleOwnerLookupResponseDto {
  plate: string;
  exists: boolean;
  owner: RfidCardOwnerInfo | null;
}

export interface ManualCheckinOverridePayload extends GateOverrideContext {
  /** Có giá trị khi xử lý tiếp 1 lượt quẹt thẻ; bỏ trống là chỉ nhập biển số. */
  cardUid?: string;
  plate: string;
}

// GET /vehicle-checkin/parking-sessions/active
export interface ActiveParkingSession {
  id: string | number;
  plate: string;
  entryTime: string;
}

// POST /vehicle-checkin/checkin/manual-override
export interface CardCheckinResponseDto extends ParkingSessionResponseDto {
  registeredPlate: string;
}

export type GateDirection = 'entry' | 'exit';

// Sự kiện 'gate:flow-event' - tiến trình từng bước của 1 lượt ở cổng thật, cùng định dạng với
// trang test luồng (/ws/dev-flow). runId đổi = lượt mới.
export type GateFlowEvent = DevFlowEvent & {
  direction: GateDirection;
  cardUid: string | null;
};

// Sự kiện 'gate:barrier-closed' - firmware báo barrier đã đóng sau khi xe qua hết (HC-SR04).
export interface GateBarrierClosedEvent {
  direction: GateDirection;
  sessionId: string;
  closedAt: string;
}

// GET /vehicle-checkin/slots + sự kiện 'gate:slots' - số chỗ chuẩn của BE (cùng số với LED 4 số
// ở cổng, ESP32 nhận qua MQTT retained 'unipark/parking/slots').
export interface ParkingSlotStatus {
  totalSlots: number;
  occupiedSlots: number;
  availableSlots: number;
}
