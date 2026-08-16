import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '@shared/services/auth.service';
import { useAuthStore } from '@shared/store/auth.store';
import { ROUTES } from '@shared/constants/api.constants';
import type { LoginFormValues } from '../constraints/login.schema';

// ============================================================
// useLogin Hook - business logic cho màn hình Login
// ============================================================
export function useLogin() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const login = async (values: LoginFormValues) => {
    setIsLoading(true);
    setServerError(null);

    try {
      const response = await authService.login({
        email: values.email,
        password: values.password,
      });

      // Cập nhật store với user + accessToken
      setAuth(response.user, response.accessToken);

      // Redirect dựa theo role
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (error: unknown) {
      const axiosError = error as {
        response?: { data?: { message?: string }; status?: number };
      };
      const status = axiosError?.response?.status;
      const message = axiosError?.response?.data?.message;

      if (status === 401) {
        setServerError('Email hoặc mật khẩu không chính xác');
      } else if (typeof message === 'string') {
        setServerError(message);
      } else {
        setServerError('Đã xảy ra lỗi. Vui lòng thử lại sau.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return { login, isLoading, serverError, clearError: () => setServerError(null) };
}
