import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reputationService } from '@shared/services/reputation.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type {
  ComplaintAction,
  ListComplaintsParams,
} from '@shared/models/reputation.model';

export const COMPLAINTS_QUERY_KEY = ['reputation', 'complaints'] as const;

// ============================================================
// useComplaints - GET /reputation/complaints theo trạng thái/nguồn, có phân trang
// ============================================================
export function useComplaints(params: ListComplaintsParams) {
  const query = useQuery({
    queryKey: [...COMPLAINTS_QUERY_KEY, params],
    queryFn: () => reputationService.listComplaints(params),
    placeholderData: keepPreviousData,
  });

  return {
    complaints: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    errorMessage: query.isError ? resolveApiErrorMessage(query.error) : null,
  };
}

interface ProcessComplaintInput {
  id: string;
  action: ComplaintAction;
  ketQua?: string;
}

// ============================================================
// useProcessComplaint - accept/reject/escalate (Bảo vệ) và admin-accept/admin-reject
// ============================================================
export function useProcessComplaint() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ id, action, ketQua }: ProcessComplaintInput) =>
      reputationService.processComplaint(id, action, ketQua),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ['reputation', 'events'] });
    },
  });

  return {
    process: mutation.mutate,
    isProcessing: mutation.isPending,
    errorMessage: mutation.isError ? resolveApiErrorMessage(mutation.error) : null,
    reset: mutation.reset,
  };
}
