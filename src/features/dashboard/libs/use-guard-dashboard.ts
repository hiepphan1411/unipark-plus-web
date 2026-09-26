import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dashboardService } from '@shared/services/dashboard.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { REPUTATION_HUB_EVENTS, reputationHub } from '@shared/services/reputation-hub';

const GUARD_DASHBOARD_KEY = ['dashboard', 'guard'] as const;
// Lượt ra/vào chưa có event realtime - hỏi lại mỗi 30s, chỉ khi tab đang mở
const REFRESH_MS = 30_000;

// ============================================================
// useGuardDashboard - GET /dashboard/guard; vi phạm/khiếu nại mới đẩy qua hub, lượt xe hỏi định kỳ
// ============================================================
export function useGuardDashboard() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: GUARD_DASHBOARD_KEY,
    queryFn: () => dashboardService.getGuard(),
    refetchInterval: REFRESH_MS,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries({ queryKey: GUARD_DASHBOARD_KEY });
    const offs = [
      REPUTATION_HUB_EVENTS.VIOLATION_NEW,
      REPUTATION_HUB_EVENTS.COMPLAINT_NEW,
      REPUTATION_HUB_EVENTS.COMPLAINT_UPDATED,
    ].map((event) => reputationHub.subscribe(event, refresh));
    return () => offs.forEach((off) => off());
  }, [queryClient]);

  return {
    data: query.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    updatedAt: query.dataUpdatedAt,
    refetch: query.refetch,
    errorMessage: query.isError ? resolveApiErrorMessage(query.error) : null,
  };
}
