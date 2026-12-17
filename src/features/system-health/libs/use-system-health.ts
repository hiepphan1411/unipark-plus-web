import { useQuery } from '@tanstack/react-query';
import { systemHealthService } from '@shared/services/system-health.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';

// Đổi trạng thái thì WebSocket (SYSTEM_HEALTH_ALERT) làm mới ngay; đây chỉ là nhịp làm mới nền
const POLL_MS = 30_000;

export function useSystemHealth() {
  const query = useQuery({
    queryKey: ['system-health'],
    queryFn: () => systemHealthService.get(),
    refetchInterval: POLL_MS,
  });
  return {
    health: query.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
    errorMessage: query.isError ? resolveApiErrorMessage(query.error) : null,
  };
}
