import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { connectGateConsoleSocket, gateMonitorService } from '@shared/services/gate-monitor.service';
import type {
  GateEntryAttemptEvent,
  GateExitAttemptEvent,
  ManualOverridePressedEvent,
  ParkingSlotStatus,
} from '@shared/models/gate-monitor.model';
import type { CheckoutPaymentConfirmedEvent } from '@shared/models/parking-session.model';
import { applyGateFlowEvent, updateBarrierStep, type GateFlowRun } from './gate-flow-run';

// ============================================================
// useGateConsoleSocket Hook - 1 kết nối WebSocket /ws/gate-monitor duy nhất cho màn hình gộp
// checkin/checkout, mở lúc mount và đóng lúc unmount. Ngoài kết quả từng lượt quẹt thẻ còn giữ
// tiến trình từng bước (gate:flow-event) của lượt đang xử lý ở mỗi cổng.
// ============================================================
export function useGateConsoleSocket() {
  const [latestEntryEvent, setLatestEntryEvent] = useState<GateEntryAttemptEvent | null>(null);
  const [latestExitEvent, setLatestExitEvent] = useState<GateExitAttemptEvent | null>(null);
  const [overrideAlert, setOverrideAlert] = useState<ManualOverridePressedEvent | null>(null);
  const [paymentConfirmedEvent, setPaymentConfirmedEvent] =
    useState<CheckoutPaymentConfirmedEvent | null>(null);
  const [entryRun, setEntryRun] = useState<GateFlowRun | null>(null);
  const [exitRun, setExitRun] = useState<GateFlowRun | null>(null);
  const [liveSlots, setLiveSlots] = useState<ParkingSlotStatus | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  // Lần đầu lấy qua REST, sau đó socket đẩy số mới mỗi khi xe vào/ra (và mỗi 30s)
  const { data: initialSlots } = useQuery({
    queryKey: ['vehicle-checkin', 'slots'],
    queryFn: () => gateMonitorService.getSlots(),
  });
  const overrideAlertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const socket = connectGateConsoleSocket({
      onEntryAttempt: (event) => setLatestEntryEvent(event),
      onExitAttempt: (event) => setLatestExitEvent(event),
      onOverridePressed: (event) => {
        setOverrideAlert(event);
        // Tự ẩn cảnh báo nút vật lý sau 15s - đây chỉ là thông báo tức thời, không phải trạng
        // thái thường trực như latestEntryEvent (vốn được thay bằng lượt quét tiếp theo).
        if (overrideAlertTimerRef.current) clearTimeout(overrideAlertTimerRef.current);
        overrideAlertTimerRef.current = setTimeout(() => setOverrideAlert(null), 15_000);
      },
      onPaymentConfirmed: (event) => {
        setPaymentConfirmedEvent(event);
        setExitRun((run) =>
          updateBarrierStep(run, 'running', 'Khách đã chuyển khoản - đã gửi lệnh mở barrier'),
        );
      },
      onFlowEvent: (event) => {
        const setRun = event.direction === 'entry' ? setEntryRun : setExitRun;
        setRun((run) => applyGateFlowEvent(run, event));
      },
      onBarrierClosed: (event) => {
        const setRun = event.direction === 'entry' ? setEntryRun : setExitRun;
        setRun((run) => updateBarrierStep(run, 'success', 'Xe đã qua hết, barrier đã đóng'));
      },
      onSlots: (status) => setLiveSlots(status),
      onConnectionChange: (connected) => setIsConnected(connected),
    });

    return () => {
      if (overrideAlertTimerRef.current) clearTimeout(overrideAlertTimerRef.current);
      socket.disconnect();
    };
  }, []);

  return {
    latestEntryEvent,
    latestExitEvent,
    overrideAlert,
    paymentConfirmedEvent,
    entryRun,
    exitRun,
    slots: liveSlots ?? initialSlots ?? null,
    isConnected,
  };
}
