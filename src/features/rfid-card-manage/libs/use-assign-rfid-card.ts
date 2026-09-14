import { useMutation } from "@tanstack/react-query";
import { rfidCardService } from "@shared/services/rfid-card.service";
import { resolveApiErrorMessage } from "@shared/utils/api-error.utils";
import type { AssignRfidCardPayload } from "@shared/models/rfid-card.model";

// ============================================================
// useAssignRfidCard Hook - gán thẻ RFID cho tài khoản (map
// POST /vehicle-checkin/rfid-cards/assign).
// ============================================================
export function useAssignRfidCard() {
  const mutation = useMutation({
    mutationFn: (payload: AssignRfidCardPayload) =>
      rfidCardService.assign(payload),
  });

  const errorMessage = mutation.isError
    ? resolveApiErrorMessage(mutation.error)
    : null;

  return {
    assign: mutation.mutate,
    result: mutation.data ?? null,
    isLoading: mutation.isPending,
    errorMessage,
    reset: mutation.reset,
  };
}
