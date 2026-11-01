import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import type { AutoScheduleApplyPayload, AutoSchedulePayload, ShiftMove, ShiftPayload } from '@shared/models/admin.model';

const SHIFTS_KEY = ['admin', 'shifts'] as const;

// ============================================================
// Hook dữ liệu màn Lịch trực bảo vệ
// ============================================================
export function useShifts(from: string, to: string) {
  return useQuery({ queryKey: [...SHIFTS_KEY, from, to], queryFn: () => adminService.listShifts(from, to) });
}

// Danh sách bảo vệ để xếp ca - chỉ tài khoản đang hoạt động
export function useGuards() {
  return useQuery({
    queryKey: ['admin', 'users', 'guards'],
    queryFn: () => adminService.listUsers({ role: 'security', status: 'active', sort: 'name', page: 1, limit: 100 }),
    staleTime: 5 * 60_000,
  });
}

export function useShiftMutations() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: SHIFTS_KEY });
  const create = useMutation({ mutationFn: (payload: ShiftPayload) => adminService.createShift(payload), onSuccess: refresh });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Omit<ShiftPayload, 'repeatWeeklyUntil'>> }) =>
      adminService.updateShift(id, payload),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: (id: string) => adminService.deleteShift(id), onSuccess: refresh });
  // Trả về promise để trang chờ lịch mới về rồi mới bỏ bản nháp, các ca không nhảy về chỗ cũ một nhịp
  const move = useMutation({
    mutationFn: (moves: ShiftMove[]) => adminService.moveShifts(moves),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SHIFTS_KEY }),
  });
  return { create, update, remove, move };
}

// Xem trước chỉ tính toán phía server, chỉ bước áp dụng mới đổi lịch nên chỉ bước đó tải lại
export function useAutoSchedule() {
  const queryClient = useQueryClient();
  const preview = useMutation({ mutationFn: (payload: AutoSchedulePayload) => adminService.previewAutoSchedule(payload) });
  const apply = useMutation({
    mutationFn: (payload: AutoScheduleApplyPayload) => adminService.applyAutoSchedule(payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: SHIFTS_KEY }),
  });
  return { preview, apply };
}
