import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rfidCardService } from "@shared/services/rfid-card.service";
import { resolveApiErrorMessage } from "@shared/utils/api-error.utils";

// ============================================================
// useRevokeRfidCard Hook - hủy thẻ RFID, gỡ liên kết chủ sở hữu (map
// DELETE /vehicle-checkin/rfid-cards/:cardUid).
// ============================================================
export function useRevokeRfidCard() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (cardUid: string) => rfidCardService.revoke(cardUid),
    // Danh sách thẻ + lịch sử gán cùng prefix 'vehicle-checkin'
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['vehicle-checkin'] }),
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
