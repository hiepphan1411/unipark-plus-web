import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '@shared/services/auth.service';
import { ROUTES } from '@shared/constants/api.constants';
import type { RegisterFormValues } from '../constraints/register.schema';

// ============================================================
// useRegister Hook - business logic cho màn hình đăng ký
// ============================================================
export function useRegister() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const register = async (values: RegisterFormValues) => {
    setIsLoading(true);
    setServerError(null);

    try {
      await authService.register({
        email: values.email,
        password: values.password,
        fullName: values.fullName || undefined,
        phoneNumber: values.phoneNumber || undefined,
      });

      setIsSuccess(true);

      // Redirect về login sau 2 giây
      setTimeout(() => {
        navigate(ROUTES.LOGIN, { replace: true });
      }, 2000);
    } catch (error: unknown) {
      const axiosError = error as {
        response?: { data?: { message?: string | string[] }; status?: number };
      };
      const status = axiosError?.response?.status;
      const rawMessage = axiosError?.response?.data?.message;

      if (status === 409) {
        setServerError('Email này đã được đăng ký. Vui lòng dùng email khác.');
      } else if (Array.isArray(rawMessage)) {
        setServerError(rawMessage[0]);
      } else if (typeof rawMessage === 'string') {
        setServerError(rawMessage);
      } else {
        setServerError('Đã xảy ra lỗi khi đăng ký. Vui lòng thử lại.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return {
    register,
    isLoading,
    serverError,
    isSuccess,
    clearError: () => setServerError(null),
  };
}
