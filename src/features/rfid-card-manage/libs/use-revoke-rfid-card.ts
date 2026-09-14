import { useMutation } from "@tanstack/react-query";
import { rfidCardService } from "@shared/services/rfid-card.service";
import { resolveApiErrorMessage } from "@shared/utils/api-error.utils";

// ============================================================
// useRevokeRfidCard Hook - hủy thẻ RFID, gỡ liên kết chủ sở hữu (map
// DELETE /vehicle-checkin/rfid-cards/:cardUid).
// ============================================================
export function useRevokeRfidCard() {
  const mutation = useMutation({
    mutationFn: (cardUid: string) => rfidCardService.revoke(cardUid),
  });

  const errorMessage = mutation.isError
    ? resolveApiErrorMessage(mutation.error)
    : null;

  return {
    revoke: mutation.mutate,
    isSuccess: mutation.isSuccess,
    isLoading: mutation.isPending,
    errorMessage,
    reset: mutation.reset,
  };
}
