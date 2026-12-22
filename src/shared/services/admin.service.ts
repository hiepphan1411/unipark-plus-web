import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  AccountSearchItem,
  AdminCamera,
  AdminPackage,
  AdminRfidCardBatch,
  AdminRfidCardRequest,
  AdminSessionDetail,
  AdminSession,
  AdminTransactionDetail,
  AdminUserDetail,
  AdminUserItem,
  AdminVehicle,
  AppNotification,
  AutoScheduleApplyPayload,
  AutoSchedulePayload,
  AutoScheduleResult,
  CameraPayload,
  CameraScanResult,
  CreateUserPayload,
  CreateSystemParameterPayload,
  GuardLeavePayload,
  GuardLeaveRequest,
  GuardLeaveReviewPayload,
  GuardShiftStatus,
  ListGuardLeavesQuery,
  ListSessionsQuery,
  ListTransactionsQuery,
  ListRfidRequestsQuery,
  ListUsersQuery,
  ListSystemParametersQuery,
  PackagePayload,
  PageQuery,
  Paginated,
  ReportData,
  ReportGranularity,
  RfidCardBatchPayload,
  RfidCardItem,
  RfidCardListFilter,
  RfidHistoryItem,
  Shift,
  ShiftMove,
  ShiftPayload,
  BusinessConfigItem,
  SystemParameterItem,
  TransactionList,
  UpdateUserPayload,
  UpdateSystemParameterPayload,
  VehicleType,
} from '../models/admin.model';

const A = API_ENDPOINTS.admin;
const G = API_ENDPOINTS.guardShifts;

// Bỏ các tham số rỗng để URL gọn và BE không nhận chuỗi rỗng
function clean<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ''),
  ) as Partial<T>;
}

export const adminService = {
  // Tài khoản
  listUsers: (query: ListUsersQuery) => http.get<Paginated<AdminUserItem>>(A.users, { params: clean(query) }),
  searchAccounts: (q: string) => http.get<AccountSearchItem[]>(`${A.users}/search`, { params: { q } }),
  getUser: (id: number) => http.get<AdminUserDetail>(`${A.users}/${id}`),
  createUser: (payload: CreateUserPayload) => http.post<AdminUserDetail>(A.users, payload),
  updateUser: (id: number, payload: UpdateUserPayload) => http.patch<AdminUserDetail>(`${A.users}/${id}`, payload),
  setUserLocked: (id: number, locked: boolean) =>
    http.patch<AdminUserDetail>(`${A.users}/${id}/${locked ? 'lock' : 'unlock'}`),

  // Thẻ RFID
  listRfidCards: (query: PageQuery & { status?: RfidCardListFilter }) =>
    http.get<Paginated<RfidCardItem>>(A.rfidCards, { params: clean(query) }),
  rfidHistory: (query: PageQuery, cardUid?: string) =>
    http.get<Paginated<RfidHistoryItem>>(
      cardUid ? `${A.rfidCards}/${encodeURIComponent(cardUid)}/history` : `${A.rfidCards}/history`,
      { params: clean(query) },
    ),

  // Đợt đăng ký thẻ RFID - mở/sửa/đóng/xoá chỉ Admin, Bảo vệ được xem
  listRfidBatches: (query: PageQuery) =>
    http.get<Paginated<AdminRfidCardBatch>>(A.rfidCardBatches, { params: clean(query) }),
  createRfidBatch: (payload: RfidCardBatchPayload) => http.post<AdminRfidCardBatch>(A.rfidCardBatches, payload),
  updateRfidBatch: (id: string, payload: Partial<RfidCardBatchPayload>) =>
    http.patch<AdminRfidCardBatch>(`${A.rfidCardBatches}/${id}`, payload),
  closeRfidBatch: (id: string) => http.post<AdminRfidCardBatch>(`${A.rfidCardBatches}/${id}/close`),
  deleteRfidBatch: (id: string) => http.delete<{ status: string }>(`${A.rfidCardBatches}/${id}`),

  // Yêu cầu cấp thẻ - Admin + Bảo vệ
  listRfidRequests: (query: ListRfidRequestsQuery) =>
    http.get<Paginated<AdminRfidCardRequest>>(A.rfidCardRequests, { params: clean(query) }),
  approveRfidRequest: (id: string) => http.post<AdminRfidCardRequest>(`${A.rfidCardRequests}/${id}/approve`),
  rejectRfidRequest: (id: string, reason: string) =>
    http.post<AdminRfidCardRequest>(`${A.rfidCardRequests}/${id}/reject`, { reason }),
  issueRfidRequest: (id: string, cardUid: string) =>
    http.post<AdminRfidCardRequest>(`${A.rfidCardRequests}/${id}/issue`, { cardUid }),

  // Phương tiện
  listVehicles: (query: PageQuery & { vehicleType?: VehicleType }) =>
    http.get<Paginated<AdminVehicle>>(A.vehicles, { params: clean(query) }),
  updateVehicle: (id: number, payload: { plate?: string; vehicleType?: VehicleType; brandName?: string }) =>
    http.patch<AdminVehicle>(`${A.vehicles}/${id}`, payload),
  deleteVehicle: (id: number) => http.delete<{ status: string }>(`${A.vehicles}/${id}`),

  // Gói dịch vụ
  listPackages: () => http.get<AdminPackage[]>(A.packages),
  createPackage: (payload: PackagePayload) => http.post<AdminPackage>(A.packages, payload),
  updatePackage: (id: number, payload: Partial<PackagePayload>) => http.patch<AdminPackage>(`${A.packages}/${id}`, payload),
  setPackageVisibility: (id: number, isActive: boolean) =>
    http.patch<AdminPackage>(`${A.packages}/${id}/visibility`, { isActive }),
  deletePackage: (id: number) => http.delete<{ status: string }>(`${A.packages}/${id}`),

  // Giao dịch & phiên gửi xe
  listTransactions: (query: ListTransactionsQuery) => http.get<TransactionList>(A.transactions, { params: clean(query) }),
  getTransaction: (id: number) => http.get<AdminTransactionDetail>(`${A.transactions}/${id}`),
  listSessions: (query: ListSessionsQuery) => http.get<Paginated<AdminSession>>(A.sessions, { params: clean(query) }),
  getSession: (id: string) => http.get<AdminSessionDetail>(`${A.sessions}/${id}`),

  // Camera
  listCameras: () => http.get<AdminCamera[]>(A.cameras),
  createCamera: (payload: CameraPayload) => http.post<AdminCamera>(A.cameras, payload),
  updateCamera: (id: string, payload: Partial<CameraPayload>) => http.patch<AdminCamera>(`${A.cameras}/${id}`, payload),
  deleteCamera: (id: string) => http.delete<{ status: string }>(`${A.cameras}/${id}`),
  /** Đi vòng qua gateway trên laptop + PowerShell nên lâu hơn request thường */
  scanCameras: () => http.post<CameraScanResult>(`${A.cameras}/scan`, undefined, { timeout: 15_000 }),
  /** Ảnh camera cần header Authorization nên lấy blob qua axios rồi tạo object URL */
  cameraSnapshot: (id: string) =>
    http.get<Blob>(`${A.cameras}/${id}/snapshot`, { responseType: 'blob', timeout: 10_000 }),

  // Lịch trực
  listShifts: (from: string, to: string, guardId?: number) =>
    http.get<Shift[]>(A.shifts, { params: clean({ from, to, guardId }) }),
  createShift: (payload: ShiftPayload) => http.post<Shift[]>(A.shifts, payload),
  updateShift: (id: string, payload: Partial<Omit<ShiftPayload, 'repeatWeeklyUntil'>>) =>
    http.patch<Shift>(`${A.shifts}/${id}`, payload),
  moveShifts: (moves: ShiftMove[]) => http.post<Shift[]>(`${A.shifts}/moves`, { moves }),
  deleteShift: (id: string) => http.delete<{ status: string }>(`${A.shifts}/${id}`),
  previewAutoSchedule: (payload: AutoSchedulePayload) => http.post<AutoScheduleResult>(`${A.shifts}/auto/preview`, payload),
  applyAutoSchedule: (payload: AutoScheduleApplyPayload) =>
    http.post<{ created: number; removed: number }>(`${A.shifts}/auto/apply`, payload),
  listLeaves: (query: ListGuardLeavesQuery) =>
    http.get<GuardLeaveRequest[]>(`${A.shifts}/leaves`, { params: clean(query) }),
  pendingLeaveCount: () => http.get<{ count: number }>(`${A.shifts}/leaves/pending-count`),
  reviewLeave: (id: string, payload: GuardLeaveReviewPayload) =>
    http.patch<{ leave: GuardLeaveRequest; removedShifts: number }>(`${A.shifts}/leaves/${id}/review`, payload),

  // Màn của bảo vệ - backend luôn lọc theo chính tài khoản đang đăng nhập
  getGuardShiftStatus: () => http.get<GuardShiftStatus>(G.status),
  listMyShifts: (from: string, to: string) => http.get<Shift[]>(G.list, { params: { from, to } }),
  listMyLeaves: () => http.get<GuardLeaveRequest[]>(G.leaves),
  createLeave: (payload: GuardLeavePayload) => http.post<GuardLeaveRequest>(G.leaves, payload),
  cancelLeave: (id: string) => http.delete<GuardLeaveRequest>(G.leave(id)),

  listNotifications: (limit: number) =>
    http.get<{ items: AppNotification[] }>(API_ENDPOINTS.notification.list, { params: { page: 1, limit } }),
  markAllNotificationsRead: () => http.patch<{ updatedCount: number }>(API_ENDPOINTS.notification.readAll),

  // Báo cáo
  getReport: (from: string, to: string, granularity: ReportGranularity) =>
    http.get<ReportData>(A.reports, { params: { from, to, granularity } }),

  // Cài đặt hệ thống
  getBusinessConfig: () => http.get<BusinessConfigItem[]>(A.businessConfig),
  updateBusinessConfig: (values: Record<string, number>) =>
    http.put<BusinessConfigItem[]>(A.businessConfig, { values }),
  listSystemParameters: (query: ListSystemParametersQuery = {}) =>
    http.get<SystemParameterItem[]>(A.systemParameters, { params: clean(query) }),
  getSystemParameterByTag: (tag: string) =>
    http.get<SystemParameterItem>(`${A.systemParameters}/by-tag/${encodeURIComponent(tag)}`),
  createSystemParameter: (payload: CreateSystemParameterPayload) =>
    http.post<SystemParameterItem>(A.systemParameters, payload),
  updateSystemParameter: (id: number, payload: UpdateSystemParameterPayload) =>
    http.patch<SystemParameterItem>(`${A.systemParameters}/${id}`, payload),
};
