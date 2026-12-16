import type { DevFlowEvent } from './dev-flow.model';
import type { CheckoutCharge } from './gate-monitor.model';
import type { CheckoutPaymentMethod } from './parking-session.model';

export type WalkInDirection = 'entry' | 'exit';

export interface WalkInCamera {
  cameraCode: string;
  captureUrl: string | null;
  /** MJPEG xem trực tiếp (ESP32-CAM: http://<ip>:81/stream) - chỉ camera khuôn mặt có. */
  streamUrl: string | null;
}

// GET /vehicle-checkin/walk-in/config
export interface WalkInConfig {
  faceCamera: WalkInCamera | null;
  entryPlateCamera: WalkInCamera | null;
  exitPlateCamera: WalkInCamera | null;
  activeDirections: WalkInDirection[];
}

// Sự kiện 'walkin:flow-event' - cùng định dạng tiến trình với trang test luồng
export type WalkInFlowEvent = DevFlowEvent & { direction: WalkInDirection };

export type WalkInOutcome = 'SUCCESS' | 'AWAITING_PAYMENT' | 'FAILED' | 'CANCELLED';

// Sự kiện 'walkin:result' - kết quả cuối 1 lượt kèm ảnh minh chứng
export interface WalkInResult {
  runId: string;
  direction: WalkInDirection;
  outcome: WalkInOutcome;
  message: string;
  plate?: string | null;
  plateImage?: string | null;
  faceImage?: string | null;
  entryFaceImage?: string | null;
  faceMatchScore?: number | null;
  faceMatchThreshold?: number | null;
  session?: {
    id: string;
    entryTime: string;
    exitTime?: string | null;
    durationMinutes?: number | null;
    feeToBePaid?: number | null;
    paymentMethod?: CheckoutPaymentMethod | null;
    qrCode?: string;
    referenceCode?: string;
    charge?: CheckoutCharge;
  };
}

export interface GuestCashPaymentResult {
  sessionId: string;
  amount: number;
  referenceCode: string | null;
}

export interface GuestPaymentHint {
  method: 'cash' | 'bank_transfer' | 'wallet' | null;
}

export type FaceAccessReason = 'complaint' | 'face_mismatch' | 'incident' | 'audit';

/** gate: ảnh khuôn mặt vãng lai ở màn cổng; history: ảnh lúc vào/ra trong Lượt gửi xe. */
export type FaceAccessSource = 'gate' | 'history';

export interface FaceAccessLogEntry {
  id: number;
  time: string;
  message: string;
  userId: number | null;
  userName: string | null;
  ipAddress: string | null;
}
