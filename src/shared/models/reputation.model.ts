// ============================================================
// Reputation - khớp với BE modules/reputation/dto
// ============================================================
export type ReputationEventType =
  | 'VIOLATION_MINOR'
  | 'VIOLATION_MODERATE'
  | 'VIOLATION_SEVERE'
  | 'FRAUD_SUSPECTED'
  | 'CHECKIN_CLEAN'
  | 'COMPLAINT_ACCEPTED'
  | 'OVERNIGHT_STAY';

export type ComplaintStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'ESCALATED';

// USER = khiếu nại người dùng gửi, SYSTEM_REVIEW = phiếu AI tạo chờ bảo vệ xác nhận
export type ComplaintSource = 'USER' | 'SYSTEM_REVIEW';

export type ComplaintAction = 'accept' | 'reject' | 'escalate' | 'admin-accept' | 'admin-reject';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface AdminReputationEventDto {
  id: string;
  loaiSuKien: ReputationEventType;
  nhanSuKien: string;
  diemAnhHuong: number;
  diemTruocKhi: number;
  diemSauKhi: number;
  anhMinhChung: string | null;
  ghiChu: string | null;
  thoiGian: string;
  userId: number;
  cameraId: string | null;
  nguoiXuLy: number | null;
  khieuNaiId: string | null;
}

export interface StaffComplaintDto {
  id: string;
  suKienGocId: string;
  lyDoKhieuNai: string;
  anhDinhKem: string | null;
  trangThai: ComplaintStatus;
  ketQua: string | null;
  thoiGianGui: string;
  thoiGianXuLy: string | null;
  suKienGoc: AdminReputationEventDto | null;
  nguon: ComplaintSource;
  userId: number;
  hoTenNguoiDung: string | null;
  nguoiXuLy: number | null;
}

export interface ListComplaintsParams {
  trangThai: ComplaintStatus;
  nguon?: ComplaintSource;
  page: number;
  limit: number;
}

export interface ListReputationEventsParams {
  userId?: number;
  loaiSuKien?: ReputationEventType;
  tuNgay?: string;
  denNgay?: string;
  page: number;
  limit: number;
}

export interface ReputationSummaryDto {
  diemUyTin: number;
  nhanTinhTrang: string;
  soNgayThongKe: number;
  viPham: { mucNhe: number; mucTrungBinh: number; mucNghiemTrong: number };
}

export interface AdminUserScoreDto extends ReputationSummaryDto {
  userId: number;
  hoTen: string | null;
  email: string;
  lichSu: Paginated<AdminReputationEventDto>;
}

// Payload WS `violation.new` phát tới màn hình bảo vệ
export interface ViolationNewEvent {
  event: AdminReputationEventDto;
  complaint: StaffComplaintDto;
}
