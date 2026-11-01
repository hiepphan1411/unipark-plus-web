import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import { UserRole } from '@shared/models/user.model';
import { useAuthStore } from '@shared/store/auth.store';
import type { GuardLeavePayload, GuardLeaveRequest, GuardLeaveReviewPayload, GuardLeaveStatus } from '@shared/models/admin.model';

const ADMIN_LEAVES_KEY = ['admin', 'leaves'] as const;
const GUARD_KEY = ['guard'] as const;
const NOTIFICATIONS_KEY = ['guard', 'notifications'] as const;
const SHIFT_NOTIFICATION_TYPES = new Set(['GUARD_SHIFT_UPDATED', 'GUARD_LEAVE_REVIEWED']);
const NOTIFICATION_LIMIT = 30;
// Web chưa nối kênh realtime của thông báo nên hỏi định kỳ, đơn nghỉ và lịch trực đổi không dày
const POLL_MS = 60_000;

export function isOnLeave(date: string, leave: Pick<GuardLeaveRequest, 'fromDate' | 'toDate'>): boolean {
  return date >= leave.fromDate && date <= leave.toDate;
}

// ---------- Bảo vệ ----------
export function useMyShifts(from: string, to: string) {
  return useQuery({
    queryKey: [...GUARD_KEY, 'shifts', from, to],
    queryFn: () => adminService.listMyShifts(from, to),
    refetchInterval: POLL_MS,
  });
}

export function useMyShiftStatus() {
  return useQuery({
    queryKey: [...GUARD_KEY, 'status'],
    queryFn: () => adminService.getGuardShiftStatus(),
    refetchInterval: POLL_MS,
  });
}

export function useMyLeaves() {
  return useQuery({ queryKey: [...GUARD_KEY, 'leaves'], queryFn: () => adminService.listMyLeaves(), refetchInterval: POLL_MS });
}

export function useMyLeaveMutations() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: [...GUARD_KEY, 'leaves'] });
  const create = useMutation({ mutationFn: (payload: GuardLeavePayload) => adminService.createLeave(payload), onSuccess: refresh });
  const cancel = useMutation({ mutationFn: (id: string) => adminService.cancelLeave(id), onSuccess: refresh });
  return { create, cancel };
}

export function useShiftNotifications() {
  const isGuard = useAuthStore((s) => s.user?.role === UserRole.SECURITY);
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: async () => {
      const { items } = await adminService.listNotifications(NOTIFICATION_LIMIT);
      return items.filter((n) => SHIFT_NOTIFICATION_TYPES.has(n.type));
    },
    enabled: isGuard,
    refetchInterval: POLL_MS,
  });
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => adminService.markAllNotificationsRead(),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}

// ---------- Admin ----------
export function useAdminLeaves(status?: GuardLeaveStatus) {
  return useQuery({
    queryKey: [...ADMIN_LEAVES_KEY, 'list', status ?? 'all'],
    queryFn: () => adminService.listLeaves({ status }),
  });
}

export function useApprovedLeaves(from: string, to: string) {
  return useQuery({
    queryKey: [...ADMIN_LEAVES_KEY, 'approved', from, to],
    queryFn: () => adminService.listLeaves({ status: 'APPROVED', from, to }),
    enabled: Boolean(from && to) && from <= to,
  });
}

export function usePendingLeaveCount() {
  const isAdmin = useAuthStore((s) => s.user?.role === UserRole.ADMIN);
  return useQuery({
    queryKey: [...ADMIN_LEAVES_KEY, 'pending-count'],
    queryFn: () => adminService.pendingLeaveCount(),
    enabled: isAdmin,
    refetchInterval: POLL_MS,
  });
}

export function useReviewLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: GuardLeaveReviewPayload }) => adminService.reviewLeave(id, payload),
    // Duyệt đơn có thể gỡ ca nên lịch cũng phải tải lại
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_LEAVES_KEY });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'shifts'] });
    },
  });
}
