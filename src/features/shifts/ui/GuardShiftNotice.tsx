import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@shared/ui/Button';
import { Modal } from '@shared/ui/Overlay';
import { adminService } from '@shared/services/admin.service';
import { GUARD_SHIFT_NOTICE_KEY, useAuthStore } from '@shared/store/auth.store';
import { formatIsoDate, parseIsoDate, todayIso } from '@shared/utils/date-range.utils';

// ============================================================
// GuardShiftNotice - báo cho bảo vệ khi đăng nhập ngoài ca trực. Chỉ thông báo, không chặn thao tác:
// ca có thể đổi đột xuất mà lịch chưa kịp cập nhật. Mỗi ngày báo một lần để tải lại trang hay mở tab
// mới không hiện lại; gọi API lỗi thì im lặng vì không biết chắc để báo "không có ca".
// ============================================================
export function GuardShiftNotice() {
  const userId = useAuthStore((s) => s.user?.id);
  const stamp = `${userId}:${todayIso()}`;
  const [settled, setSettled] = useState(() => localStorage.getItem(GUARD_SHIFT_NOTICE_KEY) === stamp);

  const status = useQuery({
    queryKey: ['guard', 'shift-status', userId],
    queryFn: () => adminService.getGuardShiftStatus(),
    enabled: !settled,
    staleTime: Infinity,
  });

  const settle = useCallback(() => {
    localStorage.setItem(GUARD_SHIFT_NOTICE_KEY, stamp);
    setSettled(true);
  }, [stamp]);

  const onDuty = status.data?.onDuty;
  useEffect(() => {
    if (onDuty) settle();
  }, [onDuty, settle]);

  const next = status.data?.next;

  return (
    <Modal
      open={!settled && onDuty === false}
      width="sm"
      title="Bạn không có ca trực"
      onClose={settle}
      footer={<Button onClick={settle}>Đã hiểu</Button>}
    >
      {next ? (
        <div className="flex flex-col gap-0.5">
          <span className="text-[14px] text-muted">Ca tiếp theo</span>
          <span className="text-[17px] font-semibold tracking-[-.01em] text-main capitalize">
            {parseIsoDate(next.date).toLocaleDateString('vi-VN', { weekday: 'long' })}, {formatIsoDate(next.date)}
          </span>
          <span className="text-[15px] text-body tabular-nums">
            {next.startTime}–{next.endTime}
            {next.location && `, ${next.location}`}
          </span>
        </div>
      ) : (
        <p className="text-[15px] text-muted">Chưa có ca nào được xếp trong 30 ngày tới.</p>
      )}
    </Modal>
  );
}
