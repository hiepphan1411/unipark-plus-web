import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import { getDeviceInfo } from '../utils/device.util';
import type {
  AccountSearchResultDto,
  AccountSummary,
  AuthResponse,
  LoginRequest,
  LoginResult,
  OtpSentResult,
  RegisterRequest,
  UserResponseDto,
} from '../models/user.model';

// ============================================================
// Auth API Service
// ============================================================
export const authService = {
  /** POST /auth/login — trả về SUCCESS hoặc NEW_DEVICE_OTP_REQUIRED */
  login: (credentials: LoginRequest) =>
    http.post<LoginResult>(API_ENDPOINTS.auth.login, {
      ...credentials,
      ...getDeviceInfo(),
    }),

  /** POST /auth/login/verify-device-otp — xác thực OTP thiết bị mới */
  verifyDeviceOtp: (loginSessionId: string, otp: string) =>
    http.post<AuthResponse>(API_ENDPOINTS.auth.loginVerifyDeviceOtp, {
      loginSessionId,
      otp,
      ...getDeviceInfo(),
    }),

  /** POST /auth/register */
  register: (data: RegisterRequest) =>
    http.post<UserResponseDto>(API_ENDPOINTS.auth.register, data),

  /** POST /auth/logout */
  logout: () => http.post<{ status: string }>(API_ENDPOINTS.auth.logout),

  /** POST /auth/logout-all */
  logoutAll: () => http.post<{ status: string }>(API_ENDPOINTS.auth.logoutAll),

  /** GET /auth/me */
  getMe: () => http.get<UserResponseDto>(API_ENDPOINTS.auth.me),

  /** GET /auth/ping */
  ping: () => http.get<{ status: string; module: string }>(API_ENDPOINTS.auth.ping),

  // ----------------------------------------------------------
  // Quên mật khẩu
  // ----------------------------------------------------------

  /** POST /auth/account-lookup — tìm tài khoản theo email */
  lookupAccounts: async (email: string): Promise<AccountSummary[]> => {
    const res = await http.post<{ accounts: AccountSummary[] }>(
      API_ENDPOINTS.auth.accountLookup,
      { email: email.trim() }
    );
    return res.accounts;
  },

  /** POST /auth/password-reset/send-otp — gửi OTP đặt lại mật khẩu */
  sendPasswordResetOtp: async (accountRef: string): Promise<OtpSentResult> => {
    const res = await http.post<OtpSentResult>(
      API_ENDPOINTS.auth.passwordResetSendOtp,
      { accountRef }
    );
    return res;
  },

  /** POST /auth/password-reset/complete — hoàn tất đặt lại mật khẩu, trả về session */
  completePasswordReset: async (payload: {
    accountRef: string;
    otp: string;
    newPassword: string;
  }): Promise<AuthResponse> => {
    const res = await http.post<AuthResponse>(
      API_ENDPOINTS.auth.passwordResetComplete,
      { ...payload, ...getDeviceInfo() }
    );
    return res;
  },

  // ----------------------------------------------------------
  // Bảo vệ gán thẻ RFID thủ công
  // ----------------------------------------------------------

  /** GET /admin/users/search — tìm tương đối theo họ tên/email/SĐT/MSSV trên 1 từ khoá */
  searchAccounts: (q: string) =>
    http.get<AccountSearchResultDto[]>(API_ENDPOINTS.auth.searchAccounts, {
      params: { q },
    }),
};
