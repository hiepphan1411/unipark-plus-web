import { useEffect, useRef, useState } from 'react';
import { connectGateConsoleSocket } from '@shared/services/gate-monitor.service';
import type {
  GateEntryAttemptEvent,
  GateExitAttemptEvent,
  ManualOverridePressedEvent,
} from '@shared/models/gate-monitor.model';
import type { CheckoutPaymentConfirmedEvent } from '@shared/models/parking-session.model';

// ============================================================
// useGateConsoleSocket Hook - 1 kết nối WebSocket /ws/gate-monitor duy nhất cho màn hình gộp
// checkin/checkout, mở lúc mount và đóng lúc unmount. Thay thế 2 hook riêng lẻ trước đây
// (use-gate-monitor-socket cho entry, use-checkout-payment-socket cho payment).
// ============================================================
export function useGateConsoleSocket() {
  const [latestEntryEvent, setLatestEntryEvent] = useState<GateEntryAttemptEvent | null>(null);
  const [latestExitEvent, setLatestExitEvent] = useState<GateExitAttemptEvent | null>(null);
  const [overrideAlert, setOverrideAlert] = useState<ManualOverridePressedEvent | null>(null);
  const [paymentConfirmedEvent, setPaymentConfirmedEvent] =
    useState<CheckoutPaymentConfirmedEvent | null>(null);
  const [isConnected, setIsConnected] = useState(false);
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
      onPaymentConfirmed: (event) => setPaymentConfirmedEvent(event),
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
    isConnected,
  };
}
