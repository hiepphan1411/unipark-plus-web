import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import type { ListSessionsQuery } from '@shared/models/admin.model';

// ============================================================
// Hook dữ liệu màn Lịch sử check-in/check-out - chỉ đọc
// ============================================================
export function useSessionList(query: ListSessionsQuery) {
  return useQuery({
    queryKey: ['admin', 'sessions', query],
    queryFn: () => adminService.listSessions(query),
    placeholderData: keepPreviousData,
  });
}

// Chi tiết có ảnh base64 khá nặng - chỉ tải khi mở drawer
export function useSessionDetail(id: string | null) {
  return useQuery({
    queryKey: ['admin', 'sessions', 'detail', id],
    queryFn: () => adminService.getSession(id!),
    enabled: id !== null,
    staleTime: 5 * 60_000,
  });
}
