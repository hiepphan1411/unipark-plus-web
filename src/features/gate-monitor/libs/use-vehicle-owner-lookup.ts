import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { gateMonitorService } from '@shared/services/gate-monitor.service';

const DEBOUNCE_MS = 350;

// ============================================================
// useVehicleOwnerLookup Hook - tra cứu chủ xe theo biển số (map
// GET /vehicle-checkin/vehicles/by-plate/:plate), debounce theo biển số bảo vệ
// đang gõ/sửa trên màn "Giám sát cổng" - copy pattern useRfidCardLookup.
// ============================================================
export function useVehicleOwnerLookup(plate: string) {
  const [debouncedPlate, setDebouncedPlate] = useState(plate);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedPlate(plate), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [plate]);

  const trimmed = debouncedPlate.trim();

  const { data, isFetching } = useQuery({
    queryKey: ['vehicle-checkin', 'vehicle-owner-lookup', trimmed],
    queryFn: () => gateMonitorService.lookupOwnerByPlate(trimmed),
    enabled: trimmed.length > 0,
  });

  return {
    result: trimmed.length > 0 ? (data ?? null) : null,
    isLooking: isFetching,
  };
}
