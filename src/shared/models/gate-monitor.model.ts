import type { RfidCardOwnerInfo } from './rfid-card.model';
import type {
  CheckoutCharge,
  CheckoutPaymentMethod,
  ParkingSessionResponseDto,
} from './parking-session.model';

// ============================================================
// GateMonitor - khớp với BE dto/gate-monitor-event.dto.ts +
// dto/vehicle-owner-lookup.dto.ts (namespace WebSocket /ws/gate-monitor)
// ============================================================
export type GateEntryAttemptOutcome =
  | 'MATCHED'
  | 'AI_LOW_CONFIDENCE'
  | 'PLATE_MISMATCH';

export interface GateEntryAttemptSessionInfo {
  id: string | number;
  entryPlate: string;
  entryTime: string;
}

// Sự kiện 'gate:entry-attempt' - bắn mỗi khi có 1 lượt quét thẻ RFID được xử lý xong
// (dù thành công hay AI thất bại), hoặc khi bảo vệ bấm nút "Khẩn cấp" trên web.
export interface GateEntryAttemptEvent {
  cardUid: string | null;
  outcome: GateEntryAttemptOutcome;
  attemptCount: number;
  detectedPlate: string | null;
  entryImage: string | null;
  requiresEmergency: boolean;
  cardOwner: RfidCardOwnerInfo | null;
  session?: GateEntryAttemptSessionInfo;
}

export type GateExitAttemptOutcome =
  | 'PLATE_DETECTED'
  | 'MATCHED'
  | 'AI_LOW_CONFIDENCE'
  | 'PLATE_MISMATCH'
  | 'SESSION_NOT_FOUND';

export interface GateExitAttemptSessionInfo {
  id: string | number;
  entryTime: string;
  exitPlate: string;
  exitTime: string;
  feeToBePaid: number | null;
  paymentMethod: CheckoutPaymentMethod;
  paymentTransactionId?: number;
  durationMinutes?: number;
  qrCode?: string;
  referenceCode?: string;
  coveredByPackage?: boolean;
  charge?: CheckoutCharge;
}

// Sự kiện 'gate:exit-attempt' - mô phỏng gate:entry-attempt nhưng cho chiều ra (quẹt thẻ ở
// đầu đọc cổng ra, hoặc submit thủ công kèm cardUid ở cột phải màn hình gộp).
export interface GateExitAttemptEvent {
  cardUid: string | null;
  outcome: GateExitAttemptOutcome;
  attemptCount: number;
  detectedPlate: string | null;
  exitImage: string | null;
  exitScanId?: string;
  requiresEmergency: boolean;
  cardOwner: RfidCardOwnerInfo | null;
  session?: GateExitAttemptSessionInfo;
}


export interface VehicleOwnerLookupResponseDto {
  plate: string;
  exists: boolean;
  owner: RfidCardOwnerInfo | null;
}

export interface ManualCheckinOverridePayload {
  cardUid: string;
  plate: string;
}

// POST /vehicle-checkin/checkin/manual-override
export interface CardCheckinResponseDto extends ParkingSessionResponseDto {
  registeredPlate: string;
}
