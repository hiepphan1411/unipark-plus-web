import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { gateAuditService } from '@shared/services/gate-audit.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { GateAuditQuery } from '@shared/models/gate-audit.model';

export function useGateAuditLog(query: GateAuditQuery) {
  const list = useQuery({
    queryKey: ['vehicle-checkin', 'gate-audit', query],
    queryFn: () => gateAuditService.list(query),
    placeholderData: keepPreviousData,
  });
  // Tính lại chuỗi băm phía máy chủ - chỉ đọc, chạy lại khi bấm Tải lại
  const chain = useQuery({
    queryKey: ['vehicle-checkin', 'gate-audit', 'verify'],
    queryFn: () => gateAuditService.verify(),
  });

  const error = list.error ?? chain.error;
  return {
    entries: list.data ?? [],
    chain: chain.data ?? null,
    isLoading: list.isLoading,
    isFetching: list.isFetching || chain.isFetching,
    refetch: () => {
      void list.refetch();
      void chain.refetch();
    },
    errorMessage: error ? resolveApiErrorMessage(error) : null,
  };
}
