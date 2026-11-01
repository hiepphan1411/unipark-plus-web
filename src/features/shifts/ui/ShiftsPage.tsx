import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { Icon } from '@shared/ui/layout';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { addDays, monthGrid, parseIsoDate, todayIso, toIsoDate } from '@shared/utils/date-range.utils';
import { SHIFT_KIND } from '@shared/constants/labels.constants';
import type { Shift } from '@shared/models/admin.model';
import { mondayOf, WEEKDAYS } from '../libs/auto-schedule';
import { isOnLeave, useApprovedLeaves, usePendingLeaveCount } from '../libs/use-guard-leaves';
import { useGuards, useShifts } from '../libs/use-shifts';
import { AutoScheduleModal } from './AutoScheduleModal';
import { LeaveReviewDrawer } from './LeaveReviewDrawer';
import { ShiftFormModal, type ShiftDraft } from './ShiftFormModal';

type View = 'week' | 'month';

function ShiftChip({ shift, showGuard, onClick }: { shift: Shift; showGuard?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => (e.stopPropagation(), onClick())}
      title={[shift.location, shift.note].filter(Boolean).join(', ') || undefined}
      className={clsx(
        // Như sự kiện trong app Lịch: vạch màu bên trái + nền nhạt cùng màu
        'flex w-full min-w-0 flex-col rounded-[8px] border-l-[3px] px-2 py-1 text-left text-[12px] leading-tight transition-colors',
        shift.kind === 'EXTRA' ? 'border-warning bg-warning/12 hover:bg-warning/20' : 'border-brand bg-brand-soft hover:bg-brand/20',
      )}
    >
      <span className="font-semibold text-main tabular-nums">
        {shift.startTime}–{shift.endTime}
        {shift.overnight && <span className="font-normal text-muted"> (+1)</span>}
      </span>
      <span className="truncate text-muted">
        {showGuard ? (shift.guard.fullName ?? shift.guard.email) : (shift.location ?? SHIFT_KIND[shift.kind].label)}
      </span>
    </button>
  );
}

// ============================================================
// ShiftsPage - "Lịch trực bảo vệ" (Admin): tuần = bảo vệ × ngày, tháng = lịch tháng
// ============================================================
export function ShiftsPage() {
  const [view, setView] = useState<View>('week');
  const [anchor, setAnchor] = useState(todayIso());
  const [draft, setDraft] = useState<ShiftDraft | null>(null);
  const [autoOpen, setAutoOpen] = useState(false);
  const [leavesOpen, setLeavesOpen] = useState(false);
  const today = todayIso();

  const range = useMemo(() => {
    if (view === 'week') {
      const from = mondayOf(anchor);
      return { from, to: addDays(from, 6) };
    }
    const first = `${anchor.slice(0, 8)}01`;
    const d = parseIsoDate(first);
    return { from: mondayOf(first), to: toIsoDate(new Date(d.getFullYear(), d.getMonth() + 1, 0)) };
  }, [view, anchor]);

  const shifts = useShifts(range.from, range.to);
  const guards = useGuards();
  const guardList = guards.data?.items ?? [];
  const approvedLeaves = useApprovedLeaves(range.from, range.to).data;
  const pendingLeaves = usePendingLeaveCount().data?.count ?? 0;
  const leaveOf = (guardId: number | null, day: string) =>
    (approvedLeaves ?? []).filter((l) => (guardId === null || l.guard.id === guardId) && isOnLeave(day, l));
  const byDate = useMemo(() => {
    const map = new Map<string, Shift[]>();
    for (const s of shifts.data ?? []) map.set(s.date, [...(map.get(s.date) ?? []), s]);
    return map;
  }, [shifts.data]);

  const move = (direction: number) => {
    if (view === 'week') setAnchor(addDays(anchor, direction * 7));
    else {
      const d = parseIsoDate(anchor);
      setAnchor(toIsoDate(new Date(d.getFullYear(), d.getMonth() + direction, 1)));
    }
  };

  const title =
    view === 'week'
      ? `${parseIsoDate(range.from).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} – ${parseIsoDate(range.to).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`
      : parseIsoDate(anchor).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(range.from, i));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <SegmentedControl
          value={view}
          onChange={setView}
          options={[
            { value: 'week', label: 'Tuần' },
            { value: 'month', label: 'Tháng' },
          ]}
        />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Kỳ trước"
            onClick={() => move(-1)}
            className="grid h-9 w-9 place-items-center rounded-full bg-surface text-brand shadow-card transition-transform active:scale-90"
          >
            <Icon name="chevronLeft" size={17} strokeWidth={2.3} />
          </button>
          <button
            type="button"
            onClick={() => setAnchor(today)}
            className="h-9 rounded-full bg-surface px-4 text-[14px] font-semibold text-brand shadow-card transition-transform active:scale-95"
          >
            Hôm nay
          </button>
          <button
            type="button"
            aria-label="Kỳ sau"
            onClick={() => move(1)}
            className="grid h-9 w-9 place-items-center rounded-full bg-surface text-brand shadow-card transition-transform active:scale-90"
          >
            <Icon name="chevronRight" size={17} strokeWidth={2.3} />
          </button>
        </div>
        <span className="text-[17px] font-semibold tracking-[-.02em] text-main capitalize tabular-nums">{title}</span>
        <Button variant="neutral" className="ml-auto" onClick={() => setLeavesOpen(true)}>
          Đơn nghỉ{pendingLeaves > 0 && <Chip tone="warning">{pendingLeaves}</Chip>}
        </Button>
        <Button
          variant="secondary"
          leftIcon={<Icon name="zap" size={16} />}
          onClick={() => setAutoOpen(true)}
          disabled={guardList.length === 0}
        >
          Xếp tự động
        </Button>
        <Button leftIcon={<Icon name="plus" size={16} />} onClick={() => setDraft({ date: today })} disabled={guardList.length === 0}>
          Xếp ca
        </Button>
      </div>

      <ErrorBanner message={shifts.isError ? resolveApiErrorMessage(shifts.error) : null} />
      {!guards.isLoading && guardList.length === 0 && (
        <div className="rounded-2xl bg-warning/12 px-4 py-3 text-[14px] font-medium text-warning">
          Chưa có tài khoản Bảo vệ đang hoạt động. Tạo ở màn "Tài khoản" với vai trò Bảo vệ để xếp ca.
        </div>
      )}

      {view === 'week' ? (
        <div className="overflow-x-auto rounded-card bg-surface shadow-card">
          <div className="grid min-w-[900px] grid-cols-[180px_repeat(7,minmax(0,1fr))]">
            <div className="border-b border-subtle px-4 pt-3.5 pb-2.5 text-[13px] font-medium text-muted">Bảo vệ</div>
            {weekDays.map((day, i) => (
              <div
                key={day}
                className="flex items-center justify-center gap-1.5 border-b border-l border-subtle px-2 pt-3 pb-2 text-[13px] font-medium text-muted"
              >
                {WEEKDAYS[i]}
                <span
                  className={clsx(
                    'grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-semibold tabular-nums',
                    day === today ? 'bg-brand text-on-brand' : 'text-main',
                  )}
                >
                  {parseIsoDate(day).getDate()}
                </span>
              </div>
            ))}
            {guardList.map((guard) => (
              <div key={guard.id} className="contents">
                <div className="flex min-w-0 items-center border-b border-subtle px-4 py-2 text-[14.5px] font-medium text-main">
                  <span className="truncate">{guard.fullName ?? guard.email}</span>
                </div>
                {weekDays.map((day) => {
                  const cell = (byDate.get(day) ?? []).filter((s) => s.guard.id === guard.id);
                  const onLeave = leaveOf(guard.id, day).length > 0;
                  return (
                    <div
                      key={day}
                      role="button"
                      tabIndex={0}
                      onClick={() => setDraft({ guardId: guard.id, date: day })}
                      onKeyDown={(e) => e.key === 'Enter' && setDraft({ guardId: guard.id, date: day })}
                      className="group flex min-h-[64px] flex-col gap-1 border-b border-l border-subtle p-1.5 transition-colors hover:bg-main/[0.03]"
                    >
                      {onLeave && <span className="rounded-md bg-success/15 px-2 py-1 text-center text-[12px] font-semibold text-success">Nghỉ</span>}
                      {cell.map((s) => (
                        <ShiftChip key={s.id} shift={s} onClick={() => setDraft({ shift: s })} />
                      ))}
                      {cell.length === 0 && !onLeave && (
                        <span className="m-auto grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-brand opacity-0 transition-opacity group-hover:opacity-100">
                          <Icon name="plus" size={14} strokeWidth={2.4} />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-card bg-surface shadow-card">
          <div className="grid grid-cols-7 border-b border-subtle">
            {WEEKDAYS.map((d) => (
              <div key={d} className="px-2 pt-3 pb-2 text-center text-[13px] font-medium text-muted">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthGrid(parseIsoDate(anchor).getFullYear(), parseIsoDate(anchor).getMonth()).map((day, i) =>
              day ? (
                <div
                  key={day}
                  role="button"
                  tabIndex={0}
                  onClick={() => setDraft({ date: day })}
                  onKeyDown={(e) => e.key === 'Enter' && setDraft({ date: day })}
                  className="flex min-h-[112px] min-w-0 flex-col gap-1 border-b border-l border-subtle p-1.5 transition-colors first:border-l-0 hover:bg-main/[0.03] [&:nth-child(7n+1)]:border-l-0"
                >
                  <span
                    className={clsx(
                      'mb-0.5 grid h-6 min-w-6 place-items-center self-end rounded-full px-1 text-[13px] font-semibold tabular-nums',
                      day === today ? 'bg-brand text-on-brand' : 'text-main',
                    )}
                  >
                    {parseIsoDate(day).getDate()}
                  </span>
                  {(byDate.get(day) ?? []).slice(0, 3).map((s) => (
                    <ShiftChip key={s.id} shift={s} showGuard onClick={() => setDraft({ shift: s })} />
                  ))}
                  {(byDate.get(day)?.length ?? 0) > 3 && (
                    <span className="px-1 text-[12px] font-medium text-muted">+{byDate.get(day)!.length - 3} ca</span>
                  )}
                  {leaveOf(null, day).length > 0 && (
                    <span className="px-1 text-[12px] font-medium text-success">{leaveOf(null, day).length} người nghỉ</span>
                  )}
                </div>
              ) : (
                <div key={`e${i}`} className="min-h-[112px] border-b border-l border-subtle bg-main/[0.02] [&:nth-child(7n+1)]:border-l-0" />
              ),
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 px-1 text-[13px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-3.5 w-1 rounded-full bg-brand" /> Ca thường
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3.5 w-1 rounded-full bg-warning" /> Ca đột xuất
        </span>
        <span>(+1) = ca qua đêm, kết thúc sáng hôm sau</span>
      </div>

      <ShiftFormModal draft={draft} guards={guardList} onClose={() => setDraft(null)} />
      {leavesOpen && <LeaveReviewDrawer onClose={() => setLeavesOpen(false)} />}
      {autoOpen && (
        <AutoScheduleModal
          guards={guardList}
          onClose={() => setAutoOpen(false)}
          onApplied={(from) => {
            setAnchor(from);
            setAutoOpen(false);
          }}
        />
      )}
    </div>
  );
}
