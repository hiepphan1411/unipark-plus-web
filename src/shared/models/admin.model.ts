import type { GateAuditLogEntry } from './gate-audit.model';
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

export interface RfidOwner {
  id: number;
  fullName: string | null;
  email: string;
  phoneNumber: string | null;
}

/** Suy ra từ is_active + locked_at + lost_at ở BE (rfid-card-status.util.ts) */
export type RfidCardStatus = 'ACTIVE' | 'LOCKED' | 'LOST' | 'REVOKED';
export type RfidCardListFilter = 'active' | 'locked' | 'lost' | 'inactive';

export interface RfidCardItem {
  cardUid: string;
  isActive: boolean;
  status: RfidCardStatus;
  lockedAt: string | null;
  lostAt: string | null;
  issuedAt: string | null;
  owner: RfidOwner | null;
  createdAt: string;
  updatedAt: string;
}

/** LOCK/UNLOCK/REPORT_LOST do chủ thẻ tự làm trên app */
export type RfidCardAction = 'ASSIGN' | 'REVOKE' | 'LOCK' | 'UNLOCK' | 'REPORT_LOST';

export interface RfidHistoryItem {
  id: string;
  cardUid: string;
  action: RfidCardAction;
  user: RfidOwner | null;
  actorName: string | null;
  note: string | null;
  createdAt: string;
}

export type RfidBatchStatus = 'UPCOMING' | 'OPEN' | 'FULL' | 'CLOSED';
export type RfidRequestStatus = 'PENDING' | 'APPROVED' | 'ISSUED' | 'REJECTED' | 'CANCELLED';
export type RfidRequestType = 'NEW' | 'REPLACEMENT';

export interface RfidBatchCounts {
  pending: number;
  approved: number;
  issued: number;
  rejected: number;
  cancelled: number;
}

export interface AdminRfidCardBatch {
  id: string;
  name: string;
  description: string | null;
  registrationStartAt: string;
  registrationEndAt: string;
  /** null = không giới hạn */
  capacity: number | null;
  remaining: number | null;
  pickupInfo: string | null;
  closedAt: string | null;
  status: RfidBatchStatus;
  counts: RfidBatchCounts;
  createdAt: string;
}

export interface RfidCardBatchPayload {
  name: string;
  description?: string;
  registrationStartAt: string;
  registrationEndAt: string;
  capacity?: number | null;
  pickupInfo?: string;
}

export interface RfidRequester {
  id: number;
  fullName: string | null;
  email: string;
  phoneNumber: string | null;
  userIdNumber: string | null;
  role: string;
}

export interface AdminRfidCardRequest {
  id: string;
  type: RfidRequestType;
  status: RfidRequestStatus;
  user: RfidRequester | null;
  batchId: string;
  batchName: string | null;
  note: string | null;
  rejectReason: string | null;
  cardUid: string | null;
  replacedCardUid: string | null;
  processedByName: string | null;
  createdAt: string;
  approvedAt: string | null;
  issuedAt: string | null;
  rejectedAt: string | null;
  cancelledAt: string | null;
}

export interface ListRfidRequestsQuery extends PageQuery {
  batchId?: string;
  status?: RfidRequestStatus;
}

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
  purchaseCount: number;
  canDelete: boolean;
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
  walletId: number | null;
  walletBalance: string | null;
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

// awaiting_payment = khách vãng lai đã quét ra nhưng chưa trả tiền, xe còn trong bãi
export type SessionStatus = 'checked_in' | 'checked_out' | 'awaiting_payment';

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
  /** Lượt vào/ra bằng tay hoặc nút khẩn cấp - rỗng là phiên chạy hoàn toàn tự động */
  gateOverrides: GateAuditLogEntry[];
}

export interface ListSessionsQuery extends PageQuery {
  status?: SessionStatus;
  owner?: 'member' | 'guest';
  from?: string;
  to?: string;
}

// face = camera khuôn mặt của luồng khách vãng lai (1 con dùng chung lượt vào và lượt ra)
export type CameraType = 'entry_gate' | 'exit_gate' | 'surveillance' | 'face';
export type RoiPoint = [number, number];

export interface AdminCamera {
  id: string;
  cameraCode: string;
  type: CameraType;
  gateId: string | null;
  ipCamera: string | null;
  /** MJPEG xem trực tiếp (ESP32-CAM: http://<ip>:81/stream) - camera khuôn mặt dùng. */
  streamUrl: string | null;
  /** Tên board khi bắt hotspot (vd esp32-E4A8F0), dùng để quét lại IP. */
  deviceName: string | null;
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
  streamUrl?: string;
  deviceName?: string;
  angleThreshold?: number;
  roi?: RoiPoint[];
}

export type CameraScanStatus = 'UPDATED' | 'UNCHANGED' | 'NOT_FOUND';

export interface CameraScanResult {
  /** Chỉ gồm camera đã khai tên thiết bị. */
  cameras: { cameraId: string; cameraCode: string; deviceName: string; status: CameraScanStatus; ip: string | null }[];
  /** Mọi board ESP đang bắt hotspot, kể cả chưa gán camera. */
  devices: { name: string; ip: string }[];
}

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

export interface ShiftMove {
  id: string;
  guardId: number;
  date: string;
}

export interface GuardShiftStatus {
  onDuty: boolean;
  current: Shift | null;
  next: Shift | null;
}

export type GuardLeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface GuardLeaveRequest {
  id: string;
  guard: { id: number; fullName: string | null; email: string };
  fromDate: string;
  toDate: string;
  reason: string;
  status: GuardLeaveStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  /** Số ca chưa bắt đầu sẽ bị gỡ nếu duyệt đơn */
  conflictingShifts: number;
}

export interface GuardLeavePayload {
  fromDate: string;
  toDate: string;
  reason: string;
}

export interface GuardLeaveReviewPayload {
  status: Exclude<GuardLeaveStatus, 'PENDING'>;
  note?: string;
}

export interface ListGuardLeavesQuery {
  status?: GuardLeaveStatus;
  from?: string;
  to?: string;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface ShiftTemplate {
  label: string;
  startTime: string;
  endTime: string;
  required: number;
  location?: string;
}

export interface GuardLeave {
  guardId: number;
  date: string;
}

export interface AutoSchedulePayload {
  from: string;
  to: string;
  templates: ShiftTemplate[];
  guardIds: number[];
  leaves: GuardLeave[];
  minRestHours: number;
  maxHoursPerWeek: number;
  maxConsecutiveDays: number;
  replaceExisting: boolean;
  /** Thiếu người vẫn phủ hết lịch, bỏ trần giờ và chia đều ca - chỉ bật khi admin đồng ý */
  fairShare?: boolean;
}

export interface AutoShiftProposal {
  guardId: number;
  date: string;
  startTime: string;
  endTime: string;
  location: string | null;
  label: string;
}

export interface AutoScheduleScore {
  cost: number;
  unfilled: number;
  hoursSpread: number;
  nightSpread: number;
  weekendSpread: number;
}

export interface AutoScheduleResult {
  from: string;
  to: string;
  proposals: AutoShiftProposal[];
  kept: { guardId: number; date: string; startTime: string; endTime: string }[];
  unfilled: { date: string; label: string; startTime: string; endTime: string; location: string | null; missing: number }[];
  guards: {
    guard: { id: number; fullName: string | null; email: string };
    shifts: number;
    hours: number;
    targetHours: number;
    nights: number;
    weekends: number;
  }[];
  totalSlots: number;
  filledSlots: number;
  replacedCount: number;
  requiredGuards: number;
  baseline: AutoScheduleScore;
  optimized: AutoScheduleScore;
  improvementPercent: number;
  iterations: number;
  durationMs: number;
  seed: number;
}

export interface AutoScheduleApplyPayload {
  from: string;
  to: string;
  shifts: AutoShiftProposal[];
  replaceExisting: boolean;
}

export type ReportGranularity = 'day' | 'week' | 'month';

export interface ReportData {
  from: string;
  to: string;
  granularity: ReportGranularity;
  totals: {
    revenue: number;
    refund: number;
    netRevenue: number;
    topup: number;
    entries: number;
    exits: number;
    violations: number;
    uniqueVehicles: number;
    avgDurationMinutes: number;
  };
  revenue: { bucket: string; parkingFee: number; packagePurchase: number; refund: number; netRevenue: number; topup: number }[];
  violationsByType: { type: string; count: number; points: number }[];
  trafficByHour: { hour: number; entries: number; exits: number }[];
}

export type BusinessConfigSection = 'parking' | 'points' | 'tiers' | 'wallet';

export interface BusinessConfigItem {
  key: string;
  section: BusinessConfigSection;
  label: string;
  hint?: string;
  unit: string;
  kind: 'number' | 'boolean';
  value: number;
  defaultValue: number;
  min: number;
  max: number;
}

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

export interface CreateSystemParameterPayload {
  tag: string;
  value: string;
  dataType: SystemParameterDataType;
  description?: string;
  isVisible?: boolean;
  module?: string;
  isMulti?: boolean;
  defaultValue?: string;
  sortOrder?: number;
  isConfigWeb?: boolean;
}

export type UpdateSystemParameterPayload = Partial<CreateSystemParameterPayload>;
