import { useMutation } from '@tanstack/react-query';
import { gateMonitorService } from '@shared/services/gate-monitor.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { ManualCheckinOverridePayload } from '@shared/models/gate-monitor.model';

// ============================================================
// useManualCheckinOverride Hook - khu "Xử lý thủ công" của cột vào bãi (map
// POST /vehicle-checkin/checkin/manual-override).
// ============================================================
export function useManualCheckinOverride() {
  const mutation = useMutation({
    mutationFn: (payload: ManualCheckinOverridePayload) =>
      gateMonitorService.manualCheckinOverride(payload),
  });

  const errorMessage = mutation.isError ? resolveApiErrorMessage(mutation.error) : null;
  // 409 = tài khoản đang có xe trong bãi - màn hình bật popup thay vì chỉ hiện dòng lỗi
  const status = (mutation.error as { response?: { status?: number } } | null)?.response?.status;

  return {
    submitOverride: mutation.mutate,
    result: mutation.data ?? null,
    isLoading: mutation.isPending,
    errorMessage,
    isAlreadyParked: status === 409,
    reset: mutation.reset,
  };
}
