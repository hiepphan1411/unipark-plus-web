import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  UserResponseDto,
} from '../models/user.model';

// ============================================================
// Auth API Service
// ============================================================
export const authService = {
  /** POST /auth/login */
  login: (credentials: LoginRequest) =>
    http.post<AuthResponse>(API_ENDPOINTS.auth.login, credentials),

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
};
