// ============================================================
// User Role – khớp với BE UserRole enum
// ============================================================
export type UserRole = 'student' | 'lecturer' | 'security' | 'admin';

export const UserRole = {
  STUDENT: 'student' as UserRole,
  LECTURER: 'lecturer' as UserRole,
  SECURITY: 'security' as UserRole,
  ADMIN: 'admin' as UserRole,
};

// ============================================================
// User Response – khớp với BE UserResponseDto
// ============================================================
export interface UserResponseDto {
  id: string;
  email: string;
  role: UserRole;
  hoTen: string | null;
  soDienThoai: string | null;
  diemUyTin: number;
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
  hoTen?: string;
  soDienThoai?: string;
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

// ============================================================
// Token Payload (decoded JWT)
// ============================================================
export interface AccessTokenPayload {
  sub: string;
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
