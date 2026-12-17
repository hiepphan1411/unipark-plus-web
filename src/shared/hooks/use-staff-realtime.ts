import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isLiveOnly, notificationHub } from '../services/notification-hub';
import { useStaffAlertStore } from '../store/staff-alert.store';
import { ROUTES } from '../constants/api.constants';

// Loại thông báo cần hiện ngay cho bảo vệ/admin đang mở web (khớp NotificationType ở core)
const ALERT_TYPES = new Set(['LOST_VEHICLE_REPORT_UPDATED', 'SYSTEM_ANNOUNCEMENT', 'SYSTEM_HEALTH_ALERT']);

/**
 * Gắn một lần trong khung web đã đăng nhập: báo mất xe, barrier mở tay, máy chủ trục trặc hiện
 * ngay thành cảnh báo nổi; mọi cập nhật báo mất xe làm mới dữ liệu đang mở mà không cần tải lại.
 */
export function useStaffRealtime(enabled: boolean) {
  const queryClient = useQueryClient();
  const push = useStaffAlertStore((s) => s.push);

  useEffect(() => {
    if (!enabled) return;
    return notificationHub.subscribe((notification) => {
      if (notification.type === 'LOST_VEHICLE_REPORT_UPDATED') {
        void queryClient.invalidateQueries({ queryKey: ['lost-vehicles'] });
      }
      if (notification.type === 'SYSTEM_HEALTH_ALERT') {
        void queryClient.invalidateQueries({ queryKey: ['system-health'] });
      }
      if (isLiveOnly(notification) || !ALERT_TYPES.has(notification.type)) return;

      const reportId = notification.data?.reportId;
      push({
        id: notification.id,
        title: notification.title,
        body: notification.body,
        urgent: notification.data?.severity === 'urgent',
        href: reportId
          ? `${ROUTES.LOST_VEHICLES}?report=${reportId}`
          : notification.type === 'SYSTEM_HEALTH_ALERT'
            ? ROUTES.SYSTEM_HEALTH
            : null,
        at: Date.now(),
      });
    });
  }, [enabled, queryClient, push]);
}
