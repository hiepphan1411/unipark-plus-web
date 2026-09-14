// ============================================================
// User Role - khớp với BE UserRole enum
// ============================================================
export type UserRole = 'student' | 'lecturer' | 'security' | 'admin';

export const UserRole = {
  STUDENT: 'student' as UserRole,
  LECTURER: 'lecturer' as UserRole,
  SECURITY: 'security' as UserRole,
  ADMIN: 'admin' as UserRole,
};

// ============================================================
// User Response - khớp với BE UserResponseDto
// ============================================================
export interface UserResponseDto {
  id: number;
  userIdNumber: string | null;
  email: string;
  role: UserRole;
  status: string;
  fullName: string | null;
  phoneNumber: string | null;
  reputationPoint: number;
  createdAt: string; // ISO date string từ JSON
}

// ============================================================
// Auth Request / Response models
// ============================================================
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName?: string;
  phoneNumber?: string;
}

export interface AuthResponse {
  user: UserResponseDto;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

// Kết quả login — thành công ngay hoặc cần OTP thiết bị mới
export type LoginResult =
  | { status: 'SUCCESS'; user: UserResponseDto; accessToken: string; refreshToken: string }
  | { status: 'NEW_DEVICE_OTP_REQUIRED'; loginSessionId: string };

// Tóm tắt tài khoản trả về khi tìm theo email (quên mật khẩu)
export interface AccountSummary {
  accountRef: string;
  fullName: string | null;
  maskedEmail: string;
  role: UserRole;
}

// Kết quả tìm tương đối tài khoản theo họ tên/email/SĐT (màn bảo vệ gán thẻ RFID)
export interface AccountSearchResultDto {
  id: number;
  userIdNumber: string | null;
  fullName: string | null;
  email: string;
  phoneNumber: string | null;
  role: UserRole;
}

// Kết quả gửi OTP — backend trả về email đã được che
export interface OtpSentResult {
  maskedEmail: string;
}

// ============================================================
// Token Payload (decoded JWT)
// ============================================================
export interface AccessTokenPayload {
  sub: number;
  role: UserRole;
  tokenVersion: number;
  jti: string;
  iat?: number;
  exp?: number;
}

// ============================================================
// Role display helpers
// ============================================================
export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Sinh viên',
  lecturer: 'Giảng viên',
  security: 'Bảo vệ',
  admin: 'Quản trị viên',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  student: 'badge-info',
  lecturer: 'badge-success',
  security: 'badge-warning',
  admin: 'badge-danger',
};
