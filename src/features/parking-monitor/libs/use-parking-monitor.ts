import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { parkingMonitorService } from '@shared/services/parking-monitor.service';
import { PARKING_HUB_EVENTS, parkingMonitorHub } from '@shared/services/parking-monitor-hub';
import type {
  CalibrationPayload,
  MonitorZonePayload,
  ParkingAreaPayload,
  ParkingViolation,
  ReviewPayload,
  ViolationQuery,
  ZoneAlert,
  ZoneSnapshot,
} from '@shared/models/parking-monitor.model';

const KEYS = {
  areas: ['parking-monitor', 'areas'] as const,
  zones: ['parking-monitor', 'zones'] as const,
  matrix: ['parking-monitor', 'matrix'] as const,
  snapshot: (zoneId: string) => ['parking-monitor', 'snapshot', zoneId] as const,
  violations: ['parking-monitor', 'violations'] as const,
  violation: (id: string) => ['parking-monitor', 'violation', id] as const,
  stats: ['parking-monitor', 'stats'] as const,
};

// ------------------------------------------------------------------ cấu hình (Admin)

export function useParkingAreas() {
  return useQuery({ queryKey: KEYS.areas, queryFn: () => parkingMonitorService.listAreas() });
}

export function useMonitorZones() {
  return useQuery({ queryKey: KEYS.zones, queryFn: () => parkingMonitorService.listZones() });
}

export function useParkingConfigMutations() {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: KEYS.areas });
    void queryClient.invalidateQueries({ queryKey: KEYS.zones });
  };
  return {
    createArea: useMutation({ mutationFn: (p: ParkingAreaPayload) => parkingMonitorService.createArea(p), onSuccess: refresh }),
    updateArea: useMutation({
      mutationFn: ({ id, payload }: { id: string; payload: Partial<ParkingAreaPayload> }) => parkingMonitorService.updateArea(id, payload),
      onSuccess: refresh,
    }),
    deleteArea: useMutation({ mutationFn: (id: string) => parkingMonitorService.deleteArea(id), onSuccess: refresh }),
    createZone: useMutation({ mutationFn: (p: MonitorZonePayload) => parkingMonitorService.createZone(p), onSuccess: refresh }),
    updateZone: useMutation({
      mutationFn: ({ id, payload }: { id: string; payload: Partial<MonitorZonePayload> }) => parkingMonitorService.updateZone(id, payload),
      onSuccess: refresh,
    }),
    deleteZone: useMutation({ mutationFn: (id: string) => parkingMonitorService.deleteZone(id), onSuccess: refresh }),
    previewCalibration: useMutation({
      mutationFn: ({ id, payload }: { id: string; payload: CalibrationPayload }) => parkingMonitorService.previewCalibration(id, payload),
    }),
    saveCalibration: useMutation({
      mutationFn: ({ id, payload }: { id: string; payload: CalibrationPayload }) => parkingMonitorService.saveCalibration(id, payload),
      onSuccess: refresh,
    }),
    captureReference: useMutation({ mutationFn: (id: string) => parkingMonitorService.captureReference(id), onSuccess: refresh }),
    applyDriftFix: useMutation({ mutationFn: (id: string) => parkingMonitorService.applyDriftFix(id), onSuccess: refresh }),
    analyzeNow: useMutation({ mutationFn: (id: string) => parkingMonitorService.analyzeNow(id) }),
  };
}

// ------------------------------------------------------------------ giám sát trực tiếp (Bảo vệ/Admin)

/** Ma trận ô của mọi vùng; bản tin WS zone.snapshot thay thẳng vào cache, không cần tải lại. */
export function useParkingMatrix() {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const [alerts, setAlerts] = useState<(ZoneAlert & { zoneId: string; zoneName: string; at: number })[]>([]);
  const query = useQuery({ queryKey: KEYS.matrix, queryFn: () => parkingMonitorService.matrix(), refetchInterval: 60_000 });

  useEffect(() => parkingMonitorHub.onStatus(setIsConnected), []);

  useEffect(() => {
    const offSnapshot = parkingMonitorHub.subscribe<ZoneSnapshot>(PARKING_HUB_EVENTS.ZONE_SNAPSHOT, (snapshot) => {
      queryClient.setQueryData<ZoneSnapshot[]>(KEYS.matrix, (current = []) => {
        const exists = current.some((z) => z.zoneId === snapshot.zoneId);
        return exists ? current.map((z) => (z.zoneId === snapshot.zoneId ? snapshot : z)) : [...current, snapshot];
      });
      // Màn đang xem ảnh của vùng này thì tải ảnh mới (bản tin WS không kèm ảnh)
      void queryClient.invalidateQueries({ queryKey: KEYS.snapshot(snapshot.zoneId) });
    });
    const offAlert = parkingMonitorHub.subscribe<ZoneAlert & { zoneId: string; zoneName: string }>(
      PARKING_HUB_EVENTS.ZONE_ALERT,
      (alert) => setAlerts((list) => [{ ...alert, at: Date.now() }, ...list].slice(0, 6)),
    );
    const offViolation = parkingMonitorHub.subscribe<ParkingViolation>(PARKING_HUB_EVENTS.VIOLATION_UPDATED, () => {
      void queryClient.invalidateQueries({ queryKey: KEYS.violations });
      void queryClient.invalidateQueries({ queryKey: KEYS.stats });
    });
    return () => {
      offSnapshot();
      offAlert();
      offViolation();
    };
  }, [queryClient]);

  return { ...query, isConnected, alerts, dismissAlerts: () => setAlerts([]) };
}

export function useZoneSnapshot(zoneId: string | null) {
  return useQuery({
    queryKey: KEYS.snapshot(zoneId ?? ''),
    queryFn: () => parkingMonitorService.snapshot(zoneId!),
    enabled: !!zoneId,
    retry: false,
    placeholderData: keepPreviousData,
  });
}

// ------------------------------------------------------------------ vi phạm

export function useParkingViolations(query: ViolationQuery) {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      parkingMonitorHub.subscribe(PARKING_HUB_EVENTS.VIOLATION_UPDATED, () => {
        void queryClient.invalidateQueries({ queryKey: KEYS.violations });
        void queryClient.invalidateQueries({ queryKey: KEYS.stats });
      }),
    [queryClient],
  );
  return useQuery({
    queryKey: [...KEYS.violations, query],
    queryFn: () => parkingMonitorService.listViolations(query),
    placeholderData: keepPreviousData,
  });
}

export function useParkingViolation(id: string | null) {
  return useQuery({
    queryKey: KEYS.violation(id ?? ''),
    queryFn: () => parkingMonitorService.violation(id!),
    enabled: !!id,
  });
}

export function useReviewViolation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReviewPayload }) => parkingMonitorService.review(id, payload),
    onSuccess: (_, { id }) => {
      void queryClient.invalidateQueries({ queryKey: KEYS.violations });
      void queryClient.invalidateQueries({ queryKey: KEYS.violation(id) });
      void queryClient.invalidateQueries({ queryKey: KEYS.stats });
    },
  });
}

export function useParkingStats() {
  return useQuery({ queryKey: KEYS.stats, queryFn: () => parkingMonitorService.stats() });
}
