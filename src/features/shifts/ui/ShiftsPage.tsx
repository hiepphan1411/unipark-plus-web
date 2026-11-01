import { useMemo, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { Icon } from '@shared/ui/layout';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { addDays, monthGrid, parseIsoDate, todayIso, toIsoDate } from '@shared/utils/date-range.utils';
import { SHIFT_KIND } from '@shared/constants/labels.constants';
import type { Shift } from '@shared/models/admin.model';
import { mondayOf, WEEKDAYS } from '../libs/auto-schedule';
import { hasStarted, shiftConflict } from '../libs/schedule-draft';
import { useDragBoard } from '../libs/use-drag-board';
import { isOnLeave, useApprovedLeaves, usePendingLeaveCount } from '../libs/use-guard-leaves';
import { useGuards, useShiftMutations, useShifts } from '../libs/use-shifts';
import { AutoScheduleModal } from './AutoScheduleModal';
import { LeaveReviewDrawer } from './LeaveReviewDrawer';
import { ShiftFormModal, type ShiftDraft } from './ShiftFormModal';

type View = 'week' | 'month';

/** Ca vừa kéo, chưa lưu. Giữ bản gốc để kéo về chỗ cũ thì tự hết thay đổi */
interface PendingMove {
  shift: Shift;
  guardId: number;
  date: string;
}

interface ShiftChipProps {
  shift: Shift;
  showGuard?: boolean;
  moved?: boolean;
  dragging?: boolean;
  /** Ca đã bắt đầu không có prop này nên không kéo được */
  dragProps?: HTMLAttributes<HTMLDivElement> & { draggable: boolean };
  onClick: () => void;
}

function ShiftChip({ shift, showGuard, moved, dragging, dragProps, onClick }: ShiftChipProps) {
  return (
    <div
      {...dragProps}
      role="button"
      tabIndex={0}
      onClick={(e) => (e.stopPropagation(), onClick())}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return;
        e.stopPropagation();
        onClick();
      }}
      title={[shift.location, shift.note].filter(Boolean).join(', ') || undefined}
      className={clsx(
        'flex w-full min-w-0 cursor-pointer flex-col rounded-[8px] px-2 py-1 text-left text-[12px] leading-tight transition-[background-color,opacity]',
        shift.kind === 'EXTRA' ? 'bg-warning/12 hover:bg-warning/20' : 'bg-brand-soft hover:bg-brand/20',
        dragProps && 'cursor-grab active:cursor-grabbing',
        dragging && 'opacity-40',
        moved && 'ring-2 ring-brand/60',
      )}
    >
      <span className="font-semibold text-main tabular-nums">
        {shift.startTime}–{shift.endTime}
        {shift.overnight && <span className="font-normal text-muted"> (+1)</span>}
      </span>
      <span className="truncate text-muted">
        {showGuard ? (shift.guard.fullName ?? shift.guard.email) : (shift.location ?? SHIFT_KIND[shift.kind].label)}
      </span>
    </div>
  );
}

// ============================================================
// ShiftsPage - "Lịch trực bảo vệ" (Admin): tuần = bảo vệ × ngày, tháng = lịch tháng.
// Kéo thả chỉ đổi trên màn hình, bấm Lưu mới ghi nên đổi nhiều ca được tính là một lần thay đổi.
// ============================================================
export function ShiftsPage() {
  const [view, setView] = useState<View>('week');
  const [anchor, setAnchor] = useState(todayIso());
  const [draft, setDraft] = useState<ShiftDraft | null>(null);
  const [autoOpen, setAutoOpen] = useState(false);
  const [leavesOpen, setLeavesOpen] = useState(false);
  const [moves, setMoves] = useState<ReadonlyMap<string, PendingMove>>(new Map());
  const [moveError, setMoveError] = useState<string | null>(null);
  const { move } = useShiftMutations();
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
  const guardList = useMemo(() => guards.data?.items ?? [], [guards.data]);
  const approvedLeaves = useApprovedLeaves(range.from, range.to).data;
  const pendingLeaves = usePendingLeaveCount().data?.count ?? 0;
  const leaveOf = (guardId: number | null, day: string) =>
    (approvedLeaves ?? []).filter((l) => (guardId === null || l.guard.id === guardId) && isOnLeave(day, l));

  // Ca đang kéo lấy từ moves để vẫn hiện đúng chỗ mới khi đổi tuần, dù bản gốc thuộc kỳ khác
  const visible = useMemo(() => {
    const moved = [...moves.values()]
      .filter((m) => m.date >= range.from && m.date <= range.to)
      .map((m) => ({ ...m.shift, date: m.date, guard: guardList.find((g) => g.id === m.guardId) ?? m.shift.guard }));
    return [...(shifts.data ?? []).filter((s) => !moves.has(s.id)), ...moved];
  }, [shifts.data, moves, range, guardList]);

  const byDate = useMemo(() => {
    const map = new Map<string, Shift[]>();
    for (const s of visible) map.set(s.date, [...(map.get(s.date) ?? []), s]);
    return map;
  }, [visible]);

  const dropShift = (shift: Shift, target: { guardId?: number; date: string }) => {
    const guardId = target.guardId ?? shift.guard.id;
    if (guardId === shift.guard.id && target.date === shift.date) return;
    move.reset();

    const others = visible
      .filter((s) => s.id !== shift.id)
      .map((s) => ({ guardId: s.guard.id, date: s.date, startTime: s.startTime, endTime: s.endTime }));
    const conflict = shiftConflict(
      { guardId, date: target.date, startTime: shift.startTime, endTime: shift.endTime },
      others,
      (guard, date) => leaveOf(guard, date).length > 0,
    );
    setMoveError(conflict);
    if (conflict) return;

    setMoves((current) => {
      const next = new Map(current);
      const original = current.get(shift.id)?.shift ?? shift;
      if (original.guard.id === guardId && original.date === target.date) next.delete(shift.id);
      else next.set(shift.id, { shift: original, guardId, date: target.date });
      return next;
    });
  };

  const drag = useDragBoard<Shift, { guardId?: number; date: string }>(dropShift);

  const chipDrag = (shift: Shift) => ({
    moved: moves.has(shift.id),
    dragging: drag.dragging?.id === shift.id,
    dragProps: hasStarted(shift) ? undefined : drag.source(shift),
  });

  const discardMoves = () => {
    setMoves(new Map());
    setMoveError(null);
    move.reset();
  };

  const saveMoves = () => {
    setMoveError(null);
    move.mutate(
      [...moves.entries()].map(([id, { guardId, date }]) => ({ id, guardId, date })),
      { onSuccess: () => setMoves(new Map()) },
    );
  };

  const stepPeriod = (direction: number) => {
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
  const hasMoves = moves.size > 0;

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
            onClick={() => stepPeriod(-1)}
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
            onClick={() => stepPeriod(1)}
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
          disabled={guardList.length === 0 || hasMoves}
        >
          Xếp tự động
        </Button>
        <Button leftIcon={<Icon name="plus" size={16} />} onClick={() => setDraft({ date: today })} disabled={guardList.length === 0}>
          Xếp ca
        </Button>
      </div>

      <ErrorBanner message={shifts.isError ? resolveApiErrorMessage(shifts.error) : move.isError ? resolveApiErrorMessage(move.error) : moveError} />
      {!guards.isLoading && guardList.length === 0 && (
        <div className="rounded-2xl bg-warning/12 px-4 py-3 text-[14px] font-medium text-warning">
          Chưa có tài khoản Bảo vệ đang hoạt động. Tạo ở màn "Tài khoản" với vai trò Bảo vệ để xếp ca.
        </div>
      )}

      {hasMoves && (
        <div className="flex animate-pill-in flex-wrap items-center gap-2.5 rounded-2xl bg-brand-soft px-4 py-2.5">
          <span className="text-[15px] font-semibold text-main">Đã đổi {moves.size} ca, chưa lưu</span>
          <Button variant="neutral" size="sm" className="ml-auto" onClick={discardMoves} disabled={move.isPending}>
            Hủy
          </Button>
          <Button size="sm" onClick={saveMoves} isLoading={move.isPending}>
            Lưu thay đổi
          </Button>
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
                  const cellKey = `${guard.id}|${day}`;
                  return (
                    <div
                      key={day}
                      role="button"
                      tabIndex={0}
                      onClick={() => setDraft({ guardId: guard.id, date: day })}
                      onKeyDown={(e) => e.key === 'Enter' && setDraft({ guardId: guard.id, date: day })}
                      {...drag.target(cellKey, { guardId: guard.id, date: day })}
                      className={clsx(
                        'group flex min-h-[64px] flex-col gap-1 border-b border-l border-subtle p-1.5 transition-colors',
                        drag.isOver(cellKey) ? 'bg-brand-soft' : 'hover:bg-main/[0.03]',
                      )}
                    >
                      {onLeave && <span className="rounded-md bg-success/15 px-2 py-1 text-center text-[12px] font-semibold text-success">Nghỉ</span>}
                      {cell.map((s) => (
                        <ShiftChip key={s.id} shift={s} {...chipDrag(s)} onClick={() => setDraft({ shift: s })} />
                      ))}
                      {cell.length === 0 && !onLeave && !drag.dragging && (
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
                  {...drag.target(day, { date: day })}
                  className={clsx(
                    'flex min-h-[112px] min-w-0 flex-col gap-1 border-b border-l border-subtle p-1.5 transition-colors first:border-l-0 [&:nth-child(7n+1)]:border-l-0',
                    drag.isOver(day) ? 'bg-brand-soft' : 'hover:bg-main/[0.03]',
                  )}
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
                    <ShiftChip key={s.id} shift={s} showGuard {...chipDrag(s)} onClick={() => setDraft({ shift: s })} />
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
          <span className="h-3.5 w-3.5 rounded-[4px] bg-brand-soft" /> Ca thường
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-[4px] bg-warning/25" /> Ca đột xuất
        </span>
        <span>(+1) = ca qua đêm, kết thúc sáng hôm sau</span>
        <span>Kéo ca sang ô khác để đổi người hoặc ngày</span>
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
