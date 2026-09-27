import type { ChipTone } from '@shared/ui/Chip';
import type { CheckoutPaymentMethod } from '@shared/models/dev-flow.model';

// Cách xử lý thanh toán lúc ra bãi (BE CheckoutPaymentMethod) -> nhãn + màu chip
export const PAYMENT_METHOD: Record<CheckoutPaymentMethod, { label: string; tone: ChipTone }> = {
  ACTIVE_PACKAGE: { label: 'Gói tháng', tone: 'brand' },
  WALLET_DEDUCTED: { label: 'Trừ ví', tone: 'success' },
  WALLET_DEBT: { label: 'Ghi nợ', tone: 'warning' },
  SEPAY_PENDING: { label: 'Chờ SePay', tone: 'info' },
};
