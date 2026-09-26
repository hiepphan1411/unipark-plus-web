import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { reputationService } from '@shared/services/reputation.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { ListReputationEventsParams } from '@shared/models/reputation.model';

// ============================================================
// useReputationLedger - GET /reputation/admin/events (Admin, chỉ đọc)
// ============================================================
export function useReputationLedger(params: ListReputationEventsParams) {
  const query = useQuery({
    queryKey: ['reputation', 'events', params],
    queryFn: () => reputationService.listEvents(params),
    placeholderData: keepPreviousData,
  });

  return {
    events: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    errorMessage: query.isError ? resolveApiErrorMessage(query.error) : null,
  };
}

// ============================================================
// useUserScore - GET /reputation/admin/users/:userId/score, chỉ gọi khi đã chọn user
// ============================================================
export function useUserScore(userId: number | null, page: number) {
  const query = useQuery({
    queryKey: ['reputation', 'events', 'user-score', userId, page],
    queryFn: () => reputationService.getUserScore(userId!, page),
    enabled: userId !== null,
    placeholderData: keepPreviousData,
  });

  return {
    score: query.data ?? null,
    isLoading: query.isLoading,
    errorMessage: query.isError ? resolveApiErrorMessage(query.error) : null,
  };
}
