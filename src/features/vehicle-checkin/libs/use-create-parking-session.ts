import { useMutation } from '@tanstack/react-query';
import { vehicleCheckinService } from '@shared/services/vehicle-checkin.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { CreateParkingSessionPayload } from '@shared/models/parking-session.model';

// ============================================================
// useCreateParkingSession Hook - business logic cho xác nhận
// cho vào bãi thủ công (map POST /vehicle-checkin/sessions)
// ============================================================
export function useCreateParkingSession() {
  const mutation = useMutation({
    mutationFn: (payload: CreateParkingSessionPayload) =>
      vehicleCheckinService.createSession(payload),
  });

  const errorMessage = mutation.isError
    ? resolveApiErrorMessage(mutation.error)
    : null;

  return {
    createSession: mutation.mutate,
    result: mutation.data ?? null,
    isLoading: mutation.isPending,
    errorMessage,
    reset: mutation.reset,
  };
}
