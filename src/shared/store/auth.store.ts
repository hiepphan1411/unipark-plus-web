import type { UserResponseDto } from '../models/user.model';
import { getAccessToken, saveAccessToken, removeAccessToken } from '../utils/token.utils';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Đăng xuất phải xóa dấu này để lần đăng nhập sau bảo vệ vẫn được báo về ca trực */
export const GUARD_SHIFT_NOTICE_KEY = 'unipark-guard-shift-notice';

// ============================================================
// Auth Store State
// ============================================================
interface AuthState {
  user: UserResponseDto | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
}

// ============================================================
// Auth Store Actions
// ============================================================
interface AuthActions {
  /** Gọi sau khi login / refresh thành công */
  setAuth: (user: UserResponseDto, accessToken: string) => void;
  /** Gọi sau khi logout hoặc refresh thất bại */
  clearAuth: () => void;
  /** Gọi khi chỉ update access token (sau refresh) */
  setAccessToken: (token: string) => void;
  /** Khởi tạo store từ localStorage khi app load */
  initialize: () => void;
}

type AuthStore = AuthState & AuthActions;

// ============================================================
// Zustand Store
// ============================================================
export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      // Initial state
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isInitialized: false,

      // Actions
      setAuth: (user, accessToken) => {
        saveAccessToken(accessToken);
        set({ user, accessToken, isAuthenticated: true, isInitialized: true });
      },

      clearAuth: () => {
        removeAccessToken();
        localStorage.removeItem(GUARD_SHIFT_NOTICE_KEY);
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
          isInitialized: true,
        });
      },

      setAccessToken: (token) => {
        saveAccessToken(token);
        set({ accessToken: token });
      },

      initialize: () => {
        const token = getAccessToken();
        if (!token) {
          set({ isInitialized: true, isAuthenticated: false });
        }
        // Nếu có token, state đã được restore từ persist middleware
        set({ isInitialized: true });
      },
    }),
    {
      name: 'unipark-auth',
      // Chỉ persist user (không persist accessToken trong localStorage của zustand
      // vì đã tự handle qua token.utils)
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// ============================================================
// Selector helpers
// ============================================================
export const selectUser = (s: AuthStore) => s.user;
export const selectIsAuthenticated = (s: AuthStore) => s.isAuthenticated;
export const selectAccessToken = (s: AuthStore) => s.accessToken;
export const selectIsInitialized = (s: AuthStore) => s.isInitialized;
