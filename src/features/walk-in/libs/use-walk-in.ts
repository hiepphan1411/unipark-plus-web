import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { connectWalkInSocket, walkInService } from '@shared/services/walk-in.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { WalkInDetection, WalkInDirection } from '@shared/models/walk-in.model';
import {
  applyBarrierClosed,
  applyFlowEvent,
  applyPaymentConfirmed,
  applyResult,
  newRun,
  type WalkInRunState,
} from './walk-in-run';

const CONFIG_KEY = ['vehicle-checkin', 'walk-in', 'config'];

// ============================================================
// useWalkIn - trạng thái realtime của 2 cổng (vào/ra) cho màn "Khách vãng lai": 1 kết nối
// WebSocket /ws/gate-monitor, mỗi cổng giữ đúng lượt mới nhất.
// ============================================================
export function useWalkIn() {
  const queryClient = useQueryClient();
  const [runs, setRuns] = useState<Record<WalkInDirection, WalkInRunState | null>>({
    entry: null,
    exit: null,
  });
  const [isConnected, setIsConnected] = useState(false);

  const { data: config, isLoading: isLoadingConfig } = useQuery({
    queryKey: CONFIG_KEY,
    queryFn: () => walkInService.getConfig(),
  });

  useEffect(() => {
    const update = (
      direction: WalkInDirection,
      fn: (run: WalkInRunState | null) => WalkInRunState | null,
    ) => setRuns((current) => ({ ...current, [direction]: fn(current[direction]) }));

    const socket = connectWalkInSocket({
      onFlowEvent: (event) => update(event.direction, (run) => applyFlowEvent(run, event)),
      onResult: (result) => update(result.direction, (run) => applyResult(run, result)),
      onDetection: (detection) =>
        queryClient.setQueryData(CONFIG_KEY, (old: typeof config) =>
          old ? { ...old, detection } : old,
        ),
      // Webhook SePay thật xác nhận đủ tiền (PaymentModule -> confirmSepayPayment). Chỉ lượt ra
      // mới chờ thanh toán; khớp đúng mã tham chiếu nên không nhận nhầm lượt khác
      onPaymentConfirmed: (event) => update('exit', (run) => applyPaymentConfirmed(run, event.referenceCode)),
      onBarrierClosed: (event) => update(event.direction, applyBarrierClosed),
      onConnectionChange: setIsConnected,
    });
    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient]);

  const start = useMutation({
    mutationFn: (direction: WalkInDirection) => walkInService.start(direction),
    // Dựng lượt mới ngay bằng runId trả về - sự kiện socket tới sau sẽ nối vào đúng lượt này
    onSuccess: ({ runId }, direction) => setRuns((current) => ({ ...current, [direction]: newRun(runId) })),
  });

  const cancel = useMutation({
    mutationFn: (direction: WalkInDirection) => walkInService.cancel(direction),
  });

  const detection = useMutation({
    mutationFn: (enabled: boolean) => walkInService.setDetection(enabled),
    onSuccess: (value: WalkInDetection) =>
      queryClient.setQueryData(CONFIG_KEY, (old: typeof config) => (old ? { ...old, detection: value } : old)),
  });

  const firstError = [start, cancel, detection].find((m) => m.isError)?.error;

  return {
    config: config ?? null,
    isLoadingConfig,
    runs,
    isConnected,
    start: start.mutate,
    isStarting: start.isPending ? start.variables : null,
    cancel: cancel.mutate,
    setDetection: detection.mutate,
    isSavingDetection: detection.isPending,
    errorMessage: firstError ? resolveApiErrorMessage(firstError) : null,
  };
}
