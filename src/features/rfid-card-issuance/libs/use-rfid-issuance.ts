import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import type { ListRfidRequestsQuery, PageQuery, RfidCardBatchPayload } from '@shared/models/admin.model';

const BATCHES_KEY = ['admin', 'rfid-batches'] as const;
const REQUESTS_KEY = ['admin', 'rfid-requests'] as const;

// ============================================================
// Đợt đăng ký thẻ (GET /admin/rfid-card-batches) + yêu cầu cấp thẻ (GET /admin/rfid-card-requests)
// ============================================================
export function useRfidBatches(query: PageQuery) {
  return useQuery({
    queryKey: [...BATCHES_KEY, query],
    queryFn: () => adminService.listRfidBatches(query),
    placeholderData: keepPreviousData,
  });
}

export function useRfidRequests(query: ListRfidRequestsQuery) {
  return useQuery({
    queryKey: [...REQUESTS_KEY, query],
    queryFn: () => adminService.listRfidRequests(query),
    placeholderData: keepPreviousData,
  });
}

export function useRfidBatchMutations() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: BATCHES_KEY });
  const create = useMutation({
    mutationFn: (payload: RfidCardBatchPayload) => adminService.createRfidBatch(payload),
    onSuccess: refresh,
  });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<RfidCardBatchPayload> }) =>
      adminService.updateRfidBatch(id, payload),
    onSuccess: refresh,
  });
  const close = useMutation({ mutationFn: (id: string) => adminService.closeRfidBatch(id), onSuccess: refresh });
  const remove = useMutation({ mutationFn: (id: string) => adminService.deleteRfidBatch(id), onSuccess: refresh });
  return { create, update, close, remove };
}

// Xử lý yêu cầu làm đổi số đếm của đợt và danh sách thẻ -> làm mới cả ba
export function useRfidRequestMutations() {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: REQUESTS_KEY });
    void queryClient.invalidateQueries({ queryKey: BATCHES_KEY });
    void queryClient.invalidateQueries({ queryKey: ['vehicle-checkin'] });
  };
  const approve = useMutation({ mutationFn: (id: string) => adminService.approveRfidRequest(id), onSuccess: refresh });
  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => adminService.rejectRfidRequest(id, reason),
    onSuccess: refresh,
  });
  const issue = useMutation({
    mutationFn: ({ id, cardUid }: { id: string; cardUid: string }) => adminService.issueRfidRequest(id, cardUid),
    onSuccess: refresh,
  });
  return { approve, reject, issue };
}
