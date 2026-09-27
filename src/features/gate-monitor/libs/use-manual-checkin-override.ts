import { useMutation } from '@tanstack/react-query';
import { gateMonitorService } from '@shared/services/gate-monitor.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { ManualCheckinOverridePayload } from '@shared/models/gate-monitor.model';

// ============================================================
// useManualCheckinOverride Hook - nút "Khẩn cấp" trên màn giám sát cổng (map
// POST /vehicle-checkin/checkin/manual-override).
// ============================================================
export function useManualCheckinOverride() {
  const mutation = useMutation({
    mutationFn: (payload: ManualCheckinOverridePayload) =>
      gateMonitorService.manualCheckinOverride(payload),
  });

  const errorMessage = mutation.isError ? resolveApiErrorMessage(mutation.error) : null;

  return {
    submitOverride: mutation.mutate,
    result: mutation.data ?? null,
    isLoading: mutation.isPending,
    errorMessage,
    reset: mutation.reset,
  };
}
