import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import { Icon, Panel } from '@shared/ui/layout';
import { LEAVE_STATUS, SHIFT_KIND } from '@shared/constants/labels.constants';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatIsoDate, formatRange, monthGrid, parseIsoDate, todayIso, toIsoDate } from '@shared/utils/date-range.utils';
import type { Shift } from '@shared/models/admin.model';
import { WEEKDAYS } from '../libs/auto-schedule';
import {
  isOnLeave,
  useMarkNotificationsRead,
  useMyLeaveMutations,
  useMyLeaves,
  useMyShifts,
  useMyShiftStatus,
  useShiftNotifications,
} from '../libs/use-guard-leaves';
import { LeaveRequestModal } from './LeaveRequestModal';

function shiftTime(shift: Shift): string {
  return `${shift.startTime}–${shift.endTime}${shift.overnight ? ' (+1)' : ''}`;
}

function shiftDay(shift: Shift): string {
  const weekday = parseIsoDate(shift.date).toLocaleDateString('vi-VN', { weekday: 'long' });
  return `${weekday}, ${formatIsoDate(shift.date)}`;
}

function SummaryCard({ label, title, detail }: { label: string; title: string; detail?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-card bg-surface px-5 py-4 shadow-card">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <span className="truncate text-[20px] font-bold tracking-[-.02em] text-main capitalize">{title}</span>
      {detail && <span className="truncate text-[14px] text-body tabular-nums">{detail}</span>}
    </div>
  );
}

function ShiftCalendar() {
  const today = todayIso();
  const [month, setMonth] = useState(`${today.slice(0, 8)}01`);
  const date = parseIsoDate(month);
  const lastDay = toIsoDate(new Date(date.getFullYear(), date.getMonth() + 1, 0));
  const shifts = useMyShifts(month, lastDay);
  const leaves = useMyLeaves();

  const byDate = useMemo(() => {
    const map = new Map<string, Shift[]>();
    for (const shift of shifts.data ?? []) map.set(shift.date, [...(map.get(shift.date) ?? []), shift]);
    return map;
  }, [shifts.data]);
  const active = (leaves.data ?? []).filter((l) => l.status === 'APPROVED' || l.status === 'PENDING');

  const move = (delta: number) => setMonth(toIsoDate(new Date(date.getFullYear(), date.getMonth() + delta, 1)));

  return (
    <div className="flex flex-col gap-3">
      <ErrorBanner message={shifts.isError ? resolveApiErrorMessage(shifts.error) : null} />
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Tháng trước"
          onClick={() => move(-1)}
          className="grid h-9 w-9 place-items-center rounded-full bg-surface text-brand shadow-card transition-transform active:scale-90"
        >
          <Icon name="chevronLeft" size={17} strokeWidth={2.3} />
        </button>
        <button
          type="button"
          aria-label="Tháng sau"
          onClick={() => move(1)}
          className="grid h-9 w-9 place-items-center rounded-full bg-surface text-brand shadow-card transition-transform active:scale-90"
        >
          <Icon name="chevronRight" size={17} strokeWidth={2.3} />
        </button>
        <span className="ml-1 text-[17px] font-semibold tracking-[-.02em] text-main capitalize tabular-nums">
          {date.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}
        </span>
      </div>

      <div className="overflow-x-auto rounded-card bg-surface shadow-card">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-7 border-b border-subtle">
            {WEEKDAYS.map((day) => (
              <div key={day} className="px-2 pt-3 pb-2 text-center text-[13px] font-medium text-muted">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthGrid(date.getFullYear(), date.getMonth()).map((day, index) => {
              if (!day) return <div key={`e${index}`} className="min-h-[96px] border-b border-l border-subtle bg-main/[0.02]" />;
              const leave = active.find((l) => isOnLeave(day, l));
              return (
                <div key={day} className="flex min-h-[96px] min-w-0 flex-col gap-1 border-b border-l border-subtle p-1.5">
                  <span
                    className={clsx(
                      'grid h-6 min-w-6 place-items-center self-end rounded-full px-1 text-[13px] font-semibold tabular-nums',
                      day === today ? 'bg-brand text-on-brand' : 'text-main',
                    )}
                  >
                    {parseIsoDate(day).getDate()}
                  </span>
                  {leave && (
                    <span
                      className={clsx(
                        'rounded-md px-1.5 py-0.5 text-[12px] font-semibold',
                        leave.status === 'APPROVED' ? 'bg-success/15 text-success' : 'bg-accent text-muted',
                      )}
                    >
                      {leave.status === 'APPROVED' ? 'Nghỉ' : 'Chờ duyệt nghỉ'}
                    </span>
                  )}
                  {(byDate.get(day) ?? []).map((shift) => (
                    <span
                      key={shift.id}
                      title={[shift.location, shift.note].filter(Boolean).join(', ') || undefined}
                      className={clsx(
                        'flex min-w-0 flex-col rounded-[8px] border-l-[3px] px-2 py-1 text-[12px] leading-tight',
                        shift.kind === 'EXTRA' ? 'border-warning bg-warning/12' : 'border-brand bg-brand-soft',
                      )}
                    >
                      <span className="font-semibold text-main tabular-nums">
                        {shift.startTime}–{shift.endTime}
                      </span>
                      <span className="truncate text-muted">{shift.location ?? SHIFT_KIND[shift.kind].label}</span>
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function LeavePanel() {
  const leaves = useMyLeaves();
  const { cancel } = useMyLeaveMutations();
  const [requesting, setRequesting] = useState(false);
  const items = leaves.data ?? [];

  return (
    <Panel
      title="Đơn xin nghỉ"
      aside={
        <Button size="sm" leftIcon={<Icon name="plus" size={14} />} onClick={() => setRequesting(true)}>
          Xin nghỉ
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <ErrorBanner message={cancel.error ? resolveApiErrorMessage(cancel.error) : null} />
        {items.length === 0 && <p className="text-[14px] text-muted">Chưa có đơn nào.</p>}
        {items.map((leave) => (
          <div key={leave.id} className="flex items-start gap-3 border-t border-subtle pt-3 first:border-t-0 first:pt-0">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-main tabular-nums">{formatRange({ from: leave.fromDate, to: leave.toDate })}</p>
              <p className="text-[14px] break-words text-body">{leave.reason}</p>
              {leave.reviewNote && <p className="mt-0.5 text-[13px] break-words text-muted">Ghi chú: {leave.reviewNote}</p>}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <Chip tone={LEAVE_STATUS[leave.status].tone}>{LEAVE_STATUS[leave.status].label}</Chip>
              {leave.status === 'PENDING' && (
                <Button variant="ghost" size="sm" onClick={() => cancel.mutate(leave.id)} disabled={cancel.isPending}>
                  Hủy đơn
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
      {requesting && <LeaveRequestModal onClose={() => setRequesting(false)} />}
    </Panel>
  );
}

function NotificationPanel() {
  const notifications = useShiftNotifications();
  const markRead = useMarkNotificationsRead();
  const items = notifications.data ?? [];
  const hasUnread = items.some((n) => !n.isRead);

  return (
    <Panel
      title="Thông báo lịch trực"
      aside={
        hasUnread && (
          <Button variant="neutral" size="sm" onClick={() => markRead.mutate()} isLoading={markRead.isPending}>
            Đọc tất cả
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-3">
        {items.length === 0 && <p className="text-[14px] text-muted">Chưa có thông báo nào.</p>}
        {items.map((item) => (
          <div key={item.id} className="flex gap-2.5 border-t border-subtle pt-3 first:border-t-0 first:pt-0">
            <span className={clsx('mt-[7px] h-2 w-2 shrink-0 rounded-full', item.isRead ? 'bg-transparent' : 'bg-brand')} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-main">{item.title}</p>
              <p className="text-[14px] break-words text-body">{item.body}</p>
              <p className="mt-0.5 text-[12.5px] text-muted tabular-nums">{new Date(item.createdAt).toLocaleString('vi-VN')}</p>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// ============================================================
// MyShiftsPage - "Lịch trực của tôi" (Bảo vệ): ca hiện tại, lịch tháng, đơn xin nghỉ, thông báo
// ============================================================
export function MyShiftsPage() {
  const status = useMyShiftStatus();
  const current = status.data?.current;
  const next = status.data?.next;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 md:grid-cols-2">
        <SummaryCard
          label="Hiện tại"
          title={!status.data ? '' : current ? 'Đang trong ca' : 'Không có ca trực'}
          detail={current ? `${shiftTime(current)}${current.location ? `, ${current.location}` : ''}` : undefined}
        />
        <SummaryCard
          label="Ca tiếp theo"
          title={!status.data ? '' : next ? shiftDay(next) : 'Chưa có ca'}
          detail={next ? `${shiftTime(next)}${next.location ? `, ${next.location}` : ''}` : undefined}
        />
      </div>
      <ShiftCalendar />
      <div className="grid gap-5 lg:grid-cols-2">
        <LeavePanel />
        <NotificationPanel />
      </div>
    </div>
  );
}
