import { useQuery } from '@tanstack/react-query';
import { authService } from '@shared/services/auth.service';
import { useAuthStore } from '@shared/store/auth.store';

export function useAccount() {
  const { user, clearAuth } = useAuthStore();

  const { data: me, isLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => authService.getMe(),
    staleTime: 5 * 60 * 1000,
  });

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Vẫn xoá phiên ở client dù API lỗi
    } finally {
      clearAuth();
    }
  };

  return { user: me ?? user, isLoading, handleLogout };
}
