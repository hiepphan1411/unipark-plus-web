import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { connectGateConsoleSocket, gateMonitorService } from '@shared/services/gate-monitor.service';
import type {
  GateEntryAttemptEvent,
  GateExitAttemptEvent,
  ManualOverridePressedEvent,
  ParkingSlotStatus,
} from '@shared/models/gate-monitor.model';
import type { CheckoutPaymentConfirmedEvent } from '@shared/models/parking-session.model';
import type { WalkInDirection } from '@shared/models/walk-in.model';
import { applyGateFlowEvent, updateBarrierStep, type GateFlowRun } from './gate-flow-run';
import {
  applyBarrierClosed,
  applyFlowEvent,
  applyPaymentConfirmed,
  applyResult,
  newRun,
  type WalkInRunState,
} from './walk-in-run';

export type GateFlowKind = 'card' | 'walk-in';

type PerGate<T> = Record<WalkInDirection, T>;

export function useGateConsoleSocket() {
  const [latestEntryEvent, setLatestEntryEvent] = useState<GateEntryAttemptEvent | null>(null);
  const [latestExitEvent, setLatestExitEvent] = useState<GateExitAttemptEvent | null>(null);
  const [overrideAlert, setOverrideAlert] = useState<ManualOverridePressedEvent | null>(null);
  const [paymentConfirmedEvent, setPaymentConfirmedEvent] =
    useState<CheckoutPaymentConfirmedEvent | null>(null);
  const [entryRun, setEntryRun] = useState<GateFlowRun | null>(null);
  const [exitRun, setExitRun] = useState<GateFlowRun | null>(null);
  const [walkInRuns, setWalkInRuns] = useState<PerGate<WalkInRunState | null>>({ entry: null, exit: null });
  // Cột của mỗi cổng hiện luồng có sự kiện gần nhất
  const [activeFlow, setActiveFlow] = useState<PerGate<GateFlowKind>>({ entry: 'card', exit: 'card' });
  const [liveSlots, setLiveSlots] = useState<ParkingSlotStatus | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { data: initialSlots } = useQuery({
    queryKey: ['vehicle-checkin', 'slots'],
    queryFn: () => gateMonitorService.getSlots(),
  });
  const overrideAlertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateWalkIn = useCallback(
    (direction: WalkInDirection, fn: (run: WalkInRunState | null) => WalkInRunState | null) =>
      setWalkInRuns((current) => ({ ...current, [direction]: fn(current[direction]) })),
    [],
  );
  const showFlow = useCallback(
    (direction: WalkInDirection, kind: GateFlowKind) =>
      setActiveFlow((current) => (current[direction] === kind ? current : { ...current, [direction]: kind })),
    [],
  );

  useEffect(() => {
    const socket = connectGateConsoleSocket({
      onEntryAttempt: (event) => setLatestEntryEvent(event),
      onExitAttempt: (event) => setLatestExitEvent(event),
      onOverridePressed: (event) => {
        setOverrideAlert(event);
        if (overrideAlertTimerRef.current) clearTimeout(overrideAlertTimerRef.current);
        overrideAlertTimerRef.current = setTimeout(() => setOverrideAlert(null), 15_000);
      },
      onPaymentConfirmed: (event) => {
        setPaymentConfirmedEvent(event);
        setExitRun((run) => updateBarrierStep(run, 'running', 'Đã nhận tiền - đã gửi lệnh mở barrier'));
        updateWalkIn('exit', (run) => applyPaymentConfirmed(run, event.referenceCode));
      },
      onFlowEvent: (event) => {
        const setRun = event.direction === 'entry' ? setEntryRun : setExitRun;
        setRun((run) => applyGateFlowEvent(run, event));
        showFlow(event.direction, 'card');
      },
      onBarrierClosed: (event) => {
        const setRun = event.direction === 'entry' ? setEntryRun : setExitRun;
        setRun((run) => updateBarrierStep(run, 'success', 'Xe đã qua hết, barrier đã đóng'));
        updateWalkIn(event.direction, applyBarrierClosed);
      },
      onWalkInFlowEvent: (event) => {
        updateWalkIn(event.direction, (run) => applyFlowEvent(run, event));
        showFlow(event.direction, 'walk-in');
      },
      onWalkInResult: (result) => {
        updateWalkIn(result.direction, (run) => applyResult(run, result));
        showFlow(result.direction, 'walk-in');
      },
      onSlots: (status) => setLiveSlots(status),
      onConnectionChange: (connected) => setIsConnected(connected),
    });

    return () => {
      if (overrideAlertTimerRef.current) clearTimeout(overrideAlertTimerRef.current);
      socket.disconnect();
    };
  }, [updateWalkIn, showFlow]);

  const beginWalkIn = useCallback(
    (direction: WalkInDirection, runId: string) => {
      updateWalkIn(direction, () => newRun(runId));
      showFlow(direction, 'walk-in');
    },
    [updateWalkIn, showFlow],
  );

  return {
    latestEntryEvent,
    latestExitEvent,
    overrideAlert,
    paymentConfirmedEvent,
    entryRun,
    exitRun,
    walkInRuns,
    activeFlow,
    beginWalkIn,
    showCardFlow: (direction: WalkInDirection) => showFlow(direction, 'card'),
    slots: liveSlots ?? initialSlots ?? null,
    isConnected,
  };
}
