import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '@shared/services/auth.service';
import { useAuthStore } from '@shared/store/auth.store';
import { ROUTES } from '@shared/constants/api.constants';
import type { LoginFormValues } from '../constraints/login.schema';

// ============================================================
// useLogin Hook - business logic cho màn hình Login
// Xử lý 2 case:
//   SUCCESS                    → setAuth + navigate dashboard
//   NEW_DEVICE_OTP_REQUIRED    → trả loginSessionId về để UI hiện OTP step
// ============================================================

type LoginPhase =
  | { phase: 'idle' }
  | { phase: 'otp'; loginSessionId: string };

export function useLogin() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loginPhase, setLoginPhase] = useState<LoginPhase>({ phase: 'idle' });

  const clearError = () => setServerError(null);

  /** Bước 1: Submit email + password */
  const login = async (values: LoginFormValues) => {
    setIsLoading(true);
    setServerError(null);

    try {
      const result = await authService.login({
        email: values.email,
        password: values.password,
      });

      if (result.status === 'NEW_DEVICE_OTP_REQUIRED') {
        setLoginPhase({ phase: 'otp', loginSessionId: result.loginSessionId });
        return;
      }

      // SUCCESS
      setAuth(result.user, result.accessToken);
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (error: unknown) {
      setServerError(resolveErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  /** Bước 2 (nếu thiết bị mới): Submit OTP */
  const verifyOtp = async (otp: string) => {
    if (loginPhase.phase !== 'otp') return;

    setIsLoading(true);
    setServerError(null);

    try {
      const result = await authService.verifyDeviceOtp(loginPhase.loginSessionId, otp);
      setAuth(result.user, result.accessToken);
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (error: unknown) {
      setServerError(resolveErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const backToCredentials = () => {
    setLoginPhase({ phase: 'idle' });
    setServerError(null);
  };

  return {
    login,
    verifyOtp,
    backToCredentials,
    isLoading,
    serverError,
    clearError,
    isOtpPhase: loginPhase.phase === 'otp',
  };
}

// ── Helper ───────────────────────────────────────────────────

function resolveErrorMessage(error: unknown): string {
  const axiosError = error as {
    response?: { data?: { message?: string }; status?: number };
  };
  const status = axiosError?.response?.status;
  const message = axiosError?.response?.data?.message;

  if (status === 401) return 'Email hoặc mật khẩu không chính xác.';
  if (status === 403) return 'Tài khoản của bạn đã bị khoá.';
  if (typeof message === 'string') return message;
  return 'Đã xảy ra lỗi. Vui lòng thử lại sau.';
}
