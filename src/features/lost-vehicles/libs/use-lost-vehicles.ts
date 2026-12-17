import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { lostVehicleService } from '@shared/services/lost-vehicle.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type {
  CreateStaffLostReportPayload,
  LostVehicleReportDetail,
  LostVehicleStatus,
  ResolveLostReportPayload,
} from '@shared/models/lost-vehicle.model';

const KEY = ['lost-vehicles'] as const;
// Vụ mới tới từ app bất kỳ lúc nào - danh sách và chấm đỏ trên menu tự làm mới
const POLL_MS = 30_000;

export function useLostVehicleList(status?: LostVehicleStatus) {
  return useQuery({
    queryKey: [...KEY, 'list', status ?? 'all'],
    queryFn: () => lostVehicleService.list(status),
    placeholderData: keepPreviousData,
    refetchInterval: POLL_MS,
  });
}

export function useLostVehicleOpenCount(enabled: boolean) {
  return useQuery({
    queryKey: [...KEY, 'open-count'],
    queryFn: () => lostVehicleService.openCount(),
    refetchInterval: POLL_MS,
    enabled,
  });
}

export function useLostVehicleDetail(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'detail', id],
    queryFn: () => lostVehicleService.detail(id!),
    enabled: id !== null,
    refetchInterval: POLL_MS,
  });
}

/** Mọi thao tác trả về hồ sơ mới - ghi thẳng vào cache chi tiết rồi làm mới danh sách. */
function useReportMutation<TVars>(fn: (vars: TVars) => Promise<LostVehicleReportDetail>) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: fn,
    onSuccess: (detail) => {
      queryClient.setQueryData([...KEY, 'detail', detail.id], detail);
      void queryClient.invalidateQueries({ queryKey: [...KEY, 'list'] });
      void queryClient.invalidateQueries({ queryKey: [...KEY, 'open-count'] });
    },
  });
  return {
    ...mutation,
    errorMessage: mutation.isError ? resolveApiErrorMessage(mutation.error) : null,
  };
}

export const useAssignLostReport = () => useReportMutation((id: string) => lostVehicleService.assign(id));

export const useAddLostReportNote = () =>
  useReportMutation(({ id, note }: { id: string; note: string }) => lostVehicleService.addNote(id, note));

export const useResolveLostReport = () =>
  useReportMutation(({ id, ...payload }: { id: string } & ResolveLostReportPayload) =>
    lostVehicleService.resolve(id, payload)
  );

export const useCreateStaffLostReport = () =>
  useReportMutation((payload: CreateStaffLostReportPayload) => lostVehicleService.createForStaff(payload));
