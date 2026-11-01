import type { ChipTone } from '../ui/Chip';
import type {
  CameraType,
  GuardLeaveStatus,
  PackageTargetRole,
  PaymentMethod,
  SessionStatus,
  ShiftKind,
  TransactionStatus,
  TransactionType,
  UserStatus,
  VehicleType,
} from '../models/admin.model';

// ============================================================
// Nhãn tiếng Việt + màu cho các enum của BE - nguồn duy nhất cho mọi màn quản trị
// ============================================================
export const USER_STATUS: Record<UserStatus, { label: string; tone: ChipTone }> = {
  active: { label: 'Hoạt động', tone: 'success' },
  locked: { label: 'Đã khóa', tone: 'danger' },
};

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  motorbike: 'Xe máy',
  electric_motorbike: 'Xe máy điện',
  electric_bike: 'Xe đạp điện',
  car: 'Ô tô',
};

export const PACKAGE_TARGET_LABELS: Record<PackageTargetRole, string> = {
  all: 'Tất cả SV/GV',
  student: 'Sinh viên',
  lecturer: 'Giảng viên',
};

export const TRANSACTION_TYPE: Record<TransactionType, { label: string; tone: ChipTone }> = {
  TOPUP: { label: 'Nạp tiền', tone: 'info' },
  PARKING_FEE: { label: 'Phí gửi xe', tone: 'brand' },
  PACKAGE_PURCHASE: { label: 'Mua gói', tone: 'success' },
  REFUND: { label: 'Hoàn tiền', tone: 'warning' },
};

export const TRANSACTION_STATUS: Record<TransactionStatus, { label: string; tone: ChipTone }> = {
  PENDING: { label: 'Đang chờ', tone: 'warning' },
  SUCCESS: { label: 'Thành công', tone: 'success' },
  FAILED: { label: 'Thất bại', tone: 'danger' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  wallet: 'Ví UniPark',
  cash: 'Tiền mặt',
  bank_transfer: 'Chuyển khoản',
};

export const SESSION_STATUS: Record<SessionStatus, { label: string; tone: ChipTone }> = {
  checked_in: { label: 'Trong bãi', tone: 'info' },
  checked_out: { label: 'Đã ra', tone: 'neutral' },
};

export const CAMERA_TYPE: Record<CameraType, { label: string; tone: ChipTone }> = {
  entry_gate: { label: 'Cổng vào', tone: 'success' },
  exit_gate: { label: 'Cổng ra', tone: 'info' },
  surveillance: { label: 'Giám sát', tone: 'warning' },
  face: { label: 'Khuôn mặt (khách vãng lai)', tone: 'brand' },
};

export const SHIFT_KIND: Record<ShiftKind, { label: string; tone: ChipTone }> = {
  REGULAR: { label: 'Ca thường', tone: 'brand' },
  EXTRA: { label: 'Đột xuất', tone: 'warning' },
};

export const LEAVE_STATUS: Record<GuardLeaveStatus, { label: string; tone: ChipTone }> = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};
