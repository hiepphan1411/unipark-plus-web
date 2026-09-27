import { useMutation } from '@tanstack/react-query';
import { vehicleCheckinService } from '@shared/services/vehicle-checkin.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { ManualCheckoutOverridePayload } from '@shared/models/parking-session.model';

// ============================================================
// useManualCheckoutOverride Hook - business logic cho xác nhận
// checkout thủ công (map POST /vehicle-checkin/checkout/manual-override)
// ============================================================
export function useManualCheckoutOverride() {
  const mutation = useMutation({
    mutationFn: (payload: ManualCheckoutOverridePayload) =>
      vehicleCheckinService.manualCheckoutOverride(payload),
  });

  const errorMessage = mutation.isError
    ? resolveApiErrorMessage(mutation.error)
    : null;

  return {
    submitCheckout: mutation.mutate,
    result: mutation.data ?? null,
    isLoading: mutation.isPending,
    errorMessage,
    reset: mutation.reset,
  };
}
