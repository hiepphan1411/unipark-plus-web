import { useQuery } from '@tanstack/react-query';
import { authService } from '@shared/services/auth.service';
import { useAuthStore } from '@shared/store/auth.store';

// ============================================================
// useDashboard Hook
// ============================================================
export function useDashboard() {
  const { user, clearAuth } = useAuthStore();

  const { data: me, isLoading: isMeLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => authService.getMe(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Logout local dù API fail
    } finally {
      clearAuth();
    }
  };

  return {
    user: me ?? user,
    isMeLoading,
    handleLogout,
  };
}
