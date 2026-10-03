import { useEffect, useState } from 'react';
import { connectGateConsoleSocket } from '@shared/services/gate-monitor.service';
import type {
  GateEntryAttemptEvent,
  GateExitAttemptEvent,
} from '@shared/models/gate-monitor.model';
import type { CheckoutPaymentConfirmedEvent } from '@shared/models/parking-session.model';

// ============================================================
// useGateConsoleSocket Hook - one WebSocket connection for the combined
// check-in/check-out gate monitor screen.
// ============================================================
export function useGateConsoleSocket() {
  const [latestEntryEvent, setLatestEntryEvent] =
    useState<GateEntryAttemptEvent | null>(null);
  const [latestExitEvent, setLatestExitEvent] =
    useState<GateExitAttemptEvent | null>(null);
  const [paymentConfirmedEvent, setPaymentConfirmedEvent] =
    useState<CheckoutPaymentConfirmedEvent | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const socket = connectGateConsoleSocket({
      onEntryAttempt: (event) => setLatestEntryEvent(event),
      onExitAttempt: (event) => setLatestExitEvent(event),
      onPaymentConfirmed: (event) => setPaymentConfirmedEvent(event),
      onConnectionChange: (connected) => setIsConnected(connected),
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const resetConsoleState = () => {
    setLatestEntryEvent(null);
    setLatestExitEvent(null);
    setPaymentConfirmedEvent(null);
  };

  return {
    latestEntryEvent,
    latestExitEvent,
    paymentConfirmedEvent,
    isConnected,
    resetConsoleState,
  };
}
