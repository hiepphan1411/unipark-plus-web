import { useQuery } from '@tanstack/react-query';
import { gateService } from '@shared/services/gate.service';

// ============================================================
// useGates Hook - GET /vehicle-checkin/gates, fetch 1 lần lúc mount màn hình gộp checkin/
// checkout. Hiện tại hệ thống chỉ có đúng 1 gate thật nên trang chỉ dùng gates[0], chưa cần
// dropdown chọn gate.
// ============================================================
export function useGates() {
  const { data, isLoading } = useQuery({
    queryKey: ['vehicle-checkin', 'gates'],
    queryFn: () => gateService.listGates(),
    staleTime: 60_000,
  });

  return { gates: data ?? [], isLoading };
}
