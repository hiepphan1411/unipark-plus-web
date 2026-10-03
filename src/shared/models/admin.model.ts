// ============================================================
// Model các màn quản trị - khớp BE modules/admin/dto và system/dto
// ============================================================
import type { UserRole } from './user.model';

export type UserStatus = 'active' | 'locked';
export type UserSort = 'newest' | 'oldest' | 'name' | 'reputation_asc' | 'reputation_desc';

export interface PageQuery {
  page: number;
  limit: number;
  q?: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// ---------- Tài khoản ----------
export interface AdminUserItem {
  id: number;
  email: string;
  fullName: string | null;
  phoneNumber: string | null;
  userIdNumber: string | null;
  role: UserRole;
  status: UserStatus;
  reputationPoint: number;
  belowWarning: boolean;
  emailVerified: boolean;
  createdAt: string;
}

export interface AdminUserDetail extends AdminUserItem {
  gender: string | null;
  dateOfBirth: string | null;
  walletBalance: string;
  vehicles: { id: number; plate: string; vehicleType: string | null; brandName: string | null; isDefault: boolean }[];
  rfidCards: { cardUid: string; isActive: boolean; assignedAt: string }[];
  stats: { totalSessions: number; inLot: boolean; violations30d: number; transactions: number };
  recentReputation: { id: string; eventType: string; impactPoints: number; pointsAfter: number; occurredAt: string }[];
}

export interface ListUsersQuery extends PageQuery {
  role?: UserRole;
  status?: UserStatus;
  sort?: UserSort;
}

export interface CreateUserPayload {
  email: string;
  fullName: string;
  password: string;
  role: UserRole;
  phoneNumber?: string;
  userIdNumber?: string;
}

export type UpdateUserPayload = Partial<Omit<CreateUserPayload, 'email' | 'password'>>;

export interface AccountSearchItem {
  id: number;
  email: string;
  fullName: string | null;
  phoneNumber: string | null;
  userIdNumber: string | null;
  role: UserRole;
}

// ---------- RFID ----------
export interface RfidOwner {
  id: number;
  fullName: string | null;
  email: string;
  phoneNumber: string | null;
}

export interface RfidCardItem {
  cardUid: string;
  isActive: boolean;
  owner: RfidOwner | null;
  createdAt: string;
  updatedAt: string;
}

export interface RfidHistoryItem {
  id: string;
  cardUid: string;
  action: 'ASSIGN' | 'REVOKE';
  user: RfidOwner | null;
  actorName: string | null;
  note: string | null;
  createdAt: string;
}

// ---------- Phương tiện ----------
export type VehicleType = 'motorbike' | 'electric_motorbike' | 'electric_bike' | 'car';

export interface AdminVehicle {
  id: number;
  plate: string;
  vehicleType: VehicleType | null;
  brandName: string | null;
  isDefault: boolean;
  inLot: boolean;
  owner: { id: number; fullName: string | null; email: string; role: string } | null;
  createdAt: string;
}

// ---------- Gói dịch vụ ----------
export type PackageTargetRole = 'all' | 'student' | 'lecturer';

export interface AdminPackage {
  id: number;
  name: string;
  price: string;
  durationDays: number;
  targetRole: PackageTargetRole;
  description: string | null;
  isActive: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PackagePayload {
  name: string;
  price: number;
  durationDays: number;
  targetRole: PackageTargetRole;
  description?: string;
  isActive?: boolean;
}

// ---------- Giao dịch ----------
export type TransactionType = 'TOPUP' | 'PARKING_FEE' | 'PACKAGE_PURCHASE' | 'REFUND';
export type TransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED';
export type PaymentMethod = 'wallet' | 'cash' | 'bank_transfer';

export interface AdminTransaction {
  id: number;
  amount: string;
  type: TransactionType;
  status: TransactionStatus;
  method: PaymentMethod | null;
  referenceCode: string | null;
  sepayTransactionId: string | null;
  createdAt: string;
  user: { id: number; fullName: string | null; email: string } | null;
}

export interface AdminTransactionDetail extends AdminTransaction {
  walletId: number;
  walletBalance: string;
  sepayRawPayload: Record<string, unknown> | null;
}

export interface TransactionList extends Paginated<AdminTransaction> {
  summary: { successAmountByType: Partial<Record<TransactionType, number>>; countByStatus: Partial<Record<TransactionStatus, number>> };
}

export interface ListTransactionsQuery extends PageQuery {
  type?: TransactionType;
  status?: TransactionStatus;
  method?: PaymentMethod;
  from?: string;
  to?: string;
}

// ---------- Phiên gửi xe ----------
export type SessionStatus = 'checked_in' | 'checked_out';

export interface AdminSession {
  id: string;
  entryPlate: string;
  exitPlate: string | null;
  entryTime: string;
  exitTime: string | null;
  status: SessionStatus;
  feeCharged: string | null;
  cardUid: string | null;
  durationMinutes: number | null;
  plateMismatch: boolean;
  hasImages: boolean;
  user: { id: number; fullName: string | null; email: string } | null;
}

export interface AdminSessionDetail extends AdminSession {
  entryImage: string | null;
  exitImage: string | null;
  packageName: string | null;
  vehiclePlate: string | null;
  entryConfirmedAt: string | null;
}

export interface ListSessionsQuery extends PageQuery {
  status?: SessionStatus;
  owner?: 'member' | 'guest';
  from?: string;
  to?: string;
}

// ---------- Camera ----------
export type CameraType = 'entry_gate' | 'exit_gate' | 'surveillance';
export type RoiPoint = [number, number];

export interface AdminCamera {
  id: string;
  cameraCode: string;
  type: CameraType;
  gateId: string | null;
  ipCamera: string | null;
  angleThreshold: number | null;
  roi: RoiPoint[];
  violationCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CameraPayload {
  cameraCode: string;
  type: CameraType;
  gateId?: string;
  ipCamera?: string;
  angleThreshold?: number;
  roi?: RoiPoint[];
}

// ---------- Lịch trực ----------
export type ShiftKind = 'REGULAR' | 'EXTRA';

export interface Shift {
  id: string;
  guard: { id: number; fullName: string | null; email: string };
  date: string;
  startTime: string;
  endTime: string;
  overnight: boolean;
  location: string | null;
  kind: ShiftKind;
  note: string | null;
}

export interface ShiftPayload {
  guardId: number;
  date: string;
  startTime: string;
  endTime: string;
  kind: ShiftKind;
  location?: string;
  note?: string;
  repeatWeeklyUntil?: string;
}

// ---------- Báo cáo ----------
export type ReportGranularity = 'day' | 'week' | 'month';

export interface ReportData {
  from: string;
  to: string;
  granularity: ReportGranularity;
  totals: {
    revenue: number;
    topup: number;
    entries: number;
    exits: number;
    violations: number;
    uniqueVehicles: number;
    avgDurationMinutes: number;
  };
  revenue: { bucket: string; parkingFee: number; packagePurchase: number; topup: number }[];
  violationsByType: { type: string; count: number; points: number }[];
  trafficByHour: { hour: number; entries: number; exits: number }[];
}

// ---------- Cài đặt hệ thống ----------
export interface SystemSettingItem {
  key: string;
  group: 'parking' | 'reputation';
  label: string;
  description: string;
  unit: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  updatedAt: string | null;
}

// ---------- Tham so he thong ----------
export type SystemParameterDataType = 'string' | 'number' | 'boolean' | 'url' | 'html' | 'file' | 'image' | 'secret';

export interface SystemParameterItem {
  id: number;
  tag: string;
  value: string | null;
  description: string | null;
  isVisible: boolean;
  createdBy: number | null;
  createdAt: string;
  updatedBy: number | null;
  updatedAt: string | null;
  module: string | null;
  dataType: SystemParameterDataType;
  isMulti: boolean;
  defaultValue: string | null;
  sortOrder: number;
  isConfigWeb: boolean;
  valueMasked: boolean;
  defaultValueMasked: boolean;
}

export interface ListSystemParametersQuery {
  q?: string;
  module?: string;
  dataType?: SystemParameterDataType;
  isVisible?: boolean;
  isConfigWeb?: boolean;
}

export interface SystemParameterPayload {
  tag: string;
  value?: string;
  description?: string;
  isVisible?: boolean;
  module?: string;
  dataType?: SystemParameterDataType;
  isMulti?: boolean;
  defaultValue?: string;
  sortOrder?: number;
  isConfigWeb?: boolean;
}
