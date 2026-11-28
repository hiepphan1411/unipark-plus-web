import type { CheckoutCharge } from './gate-monitor.model';

// ============================================================
// ParkingSession - khớp với BE ParkingSessionResponseDto
// ============================================================
export type ParkingSessionStatus = 'checked_in' | 'checked_out' | 'awaiting_payment';

export interface ParkingSessionResponseDto {
  id: number;
  userId: number | null;
  vehicleId: number;
  entryTime: string; // ISO date string từ JSON
  exitTime: string | null;
  entryPlate: string;
  exitPlate: string | null;
  entryImage: string | null; // data URI JPEG (base64)
  exitImage: string | null;
  status: ParkingSessionStatus;
  feeToBePaid: number | null;
  checkoutPaymentMethod?: CheckoutPaymentMethod | null;
  paymentTransactionId?: number | null;
  durationMinutes?: number | null;
  reputationDiscount?: number | null;
}

export interface CreateParkingSessionPayload {
  image: File;
  userId?: number;
}

// POST /vehicle-checkin/checkout/manual-override
export type CheckoutPaymentMethod =
  | 'ACTIVE_PACKAGE'
  | 'WALLET_DEDUCTED'
  | 'WALLET_DEBT'
  | 'SEPAY_PENDING';

export interface ManualCheckoutOverridePayload {
  plate: string;
  /** Có giá trị khi submit đi kèm 1 lượt quẹt thẻ lúc ra ở màn hình gộp checkin/checkout - BE
   * sẽ gắn ảnh đã cache + publish lệnh mở barrier + báo WebSocket gate:exit-attempt. */
  cardUid?: string;
  /** Lượt đến từ emergency scan cổng ra - BE lấy ảnh đã cache của lượt scan đó. */
  exitScanId?: string;
}

export interface ManualCheckoutOverrideResponseDto extends ParkingSessionResponseDto {
  paymentMethod: CheckoutPaymentMethod;
  coveredByPackage?: boolean;
  /** Breakdown phí gốc (phí lượt + phạt qua đêm) trước khi áp gói/ví/QR. */
  charge?: CheckoutCharge;
  /** Data URL ảnh QR VietQR - chỉ có khi paymentMethod = SEPAY_PENDING. */
  qrCode?: string;
  /** Mã tham chiếu đối soát webhook SePay - chỉ có khi paymentMethod = SEPAY_PENDING. */
  referenceCode?: string;
}

// Sự kiện WebSocket 'checkout:payment-confirmed' (namespace /ws/gate-monitor) - bắn khi SePay
// webhook xác nhận khách vãng lai đã chuyển khoản đủ tiền cho 1 phiên đang chờ thanh toán.
export interface CheckoutPaymentConfirmedEvent {
  sessionId: string;
  referenceCode: string;
  exitPlate: string;
}
