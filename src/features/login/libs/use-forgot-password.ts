import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '@shared/services/auth.service';
import { useAuthStore } from '@shared/store/auth.store';
import { ROUTES } from '@shared/constants/api.constants';
import type { AccountSummary } from '@shared/models/user.model';

// ============================================================
// useForgotPassword Hook - business logic 4 bước
//
//  email → accounts → otp → password → auto-login → dashboard
// ============================================================

export type ForgotStep = 'email' | 'accounts' | 'otp' | 'password';

export interface ForgotPasswordState {
  step: ForgotStep;
  email: string;
  accounts: AccountSummary[];
  selectedRef: string | null;
  maskedEmail: string;
  otp: string;
  isBusy: boolean;
  error: string | null;
}

const INITIAL_STATE: ForgotPasswordState = {
  step: 'email',
  email: '',
  accounts: [],
  selectedRef: null,
  maskedEmail: '',
  otp: '',
  isBusy: false,
  error: null,
};

export function useForgotPassword() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [state, setState] = useState<ForgotPasswordState>(INITIAL_STATE);

  const patch = (partial: Partial<ForgotPasswordState>) =>
    setState((prev) => ({ ...prev, ...partial }));

  const clearError = () => patch({ error: null });

  // ── Bước 1: Tìm tài khoản theo email ────────────────────────
  const handleLookup = async (email: string) => {
    if (!email.trim()) return;

    patch({ isBusy: true, error: null, email });
    try {
      const accounts = await authService.lookupAccounts(email);
      patch({
        accounts,
        selectedRef: accounts.length === 1 ? accounts[0].accountRef : null,
        step: 'accounts',
      });
    } catch (err) {
      patch({ error: resolveError(err) });
    } finally {
      patch({ isBusy: false });
    }
  };

  // ── Bước 2: Gửi OTP cho tài khoản đã chọn ──────────────────
  const handleSendOtp = async () => {
    if (!state.selectedRef) return;

    patch({ isBusy: true, error: null });
    try {
      const result = await authService.sendPasswordResetOtp(state.selectedRef);
      patch({ maskedEmail: result.maskedEmail, otp: '', step: 'otp' });
    } catch (err) {
      patch({ error: resolveError(err) });
    } finally {
      patch({ isBusy: false });
    }
  };

  // ── Bước 2→3: Resend OTP (không đổi step) ──────────────────
  const handleResendOtp = async () => {
    if (!state.selectedRef) return;
    await authService.sendPasswordResetOtp(state.selectedRef).catch(() => undefined);
  };

  // ── Bước 3→4: OTP nhập xong, sang bước đặt mật khẩu ───────
  const handleOtpConfirmed = (otp: string) => {
    patch({ otp, step: 'password', error: null });
  };

  // ── Bước 4: Hoàn tất đặt lại mật khẩu + tự đăng nhập ──────
  const handleCompleteReset = async (newPassword: string, confirmPassword: string) => {
    if (newPassword.length < 8) {
      patch({ error: 'Mật khẩu phải có ít nhất 8 ký tự.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      patch({ error: 'Mật khẩu xác nhận không khớp.' });
      return;
    }
    if (!state.selectedRef) return;

    patch({ isBusy: true, error: null });
    try {
      const session = await authService.completePasswordReset({
        accountRef: state.selectedRef,
        otp: state.otp,
        newPassword,
      });
      setAuth(session.user, session.accessToken);
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      patch({ error: resolveError(err) });
      // Nếu OTP sai, cho quay lại bước nhập OTP
      if (isOtpError(err)) {
        patch({ step: 'otp', otp: '' });
      }
    } finally {
      patch({ isBusy: false });
    }
  };

  // ── Navigation helpers ───────────────────────────────────────
  const goToEmail = () => patch({ step: 'email', error: null });
  const goToAccounts = () => patch({ step: 'accounts', error: null });
  const goToOtp = () => patch({ step: 'otp', error: null });
  const setSelectedRef = (ref: string) => patch({ selectedRef: ref, error: null });

  return {
    state,
    clearError,
    handleLookup,
    handleSendOtp,
    handleResendOtp,
    handleOtpConfirmed,
    handleCompleteReset,
    goToEmail,
    goToAccounts,
    goToOtp,
    setSelectedRef,
  };
}

// ── Helpers ───────────────────────────────────────────────────

function resolveError(error: unknown): string {
  const axiosError = error as {
    response?: { data?: { message?: string }; status?: number };
  };
  const message = axiosError?.response?.data?.message;
  if (typeof message === 'string') return message;
  return 'Đã xảy ra lỗi. Vui lòng thử lại sau.';
}

function isOtpError(error: unknown): boolean {
  const axiosError = error as { response?: { status?: number } };
  return axiosError?.response?.status === 400;
}
