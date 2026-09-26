import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { dashboardService } from '@shared/services/dashboard.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { AdminDashboardParams } from '@shared/models/dashboard.model';

// ============================================================
// useAdminDashboard - GET /dashboard/admin; không poll, làm mới khi đổi kỳ/quay lại tab/bấm làm mới
// ============================================================
export function useAdminDashboard(params: AdminDashboardParams) {
  const query = useQuery({
    queryKey: ['dashboard', 'admin', params],
    queryFn: () => dashboardService.getAdmin(params),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  return {
    data: query.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    updatedAt: query.dataUpdatedAt,
    refetch: query.refetch,
    errorMessage: query.isError ? resolveApiErrorMessage(query.error) : null,
  };
}
