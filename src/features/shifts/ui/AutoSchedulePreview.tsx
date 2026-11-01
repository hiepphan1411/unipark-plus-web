import { useMemo } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import { addDays, formatIsoDate, parseIsoDate, rangeLength } from '@shared/utils/date-range.utils';
import type { AutoScheduleResult } from '@shared/models/admin.model';
import { WEEKDAYS } from '../libs/auto-schedule';
import { guardLoads, openSlots, ruleWarnings, type DraftShift, type OpenSlot, type ScheduleRules } from '../libs/schedule-draft';
import { useDragBoard } from '../libs/use-drag-board';

const MAX_UNFILLED_SHOWN = 6;

type DragItem = { kind: 'shift'; key: number } | { kind: 'slot'; slot: OpenSlot };

function spread(values: number[]): number {
  return values.length ? Math.max(...values) - Math.min(...values) : 0;
}

function Stat({ label, value, baseline }: { label: string; value: string; baseline?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-2xl bg-accent px-4 py-3">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <span className="text-[22px] leading-tight font-bold tracking-[-.02em] text-main tabular-nums">{value}</span>
      {baseline && <span className="text-[12.5px] text-muted tabular-nums">{baseline}</span>}
    </div>
  );
}

interface EditorProps {
  result: AutoScheduleResult;
  shifts: DraftShift[];
  open: OpenSlot[];
  isOff: (guardId: number, date: string) => boolean;
  onMove: (key: number, guardId: number, date: string) => void;
  onRemove: (key: number) => void;
  onFill: (slot: OpenSlot, guardId: number, date: string) => void;
}

// Lịch dạng bảo vệ × ngày: ca mới theo tên ca kéo thả được, ca đang giữ theo giờ và đứng yên,
// cột đầu ghim khi cuộn ngang
function ProposalGrid({ result, shifts, open, isOff, onMove, onRemove, onFill }: EditorProps) {
  const days = useMemo(
    () => Array.from({ length: rangeLength(result) }, (_, i) => addDays(result.from, i)),
    [result],
  );
  const drag = useDragBoard<DragItem, { guardId: number; date: string }>((item, target) => {
    if (item.kind === 'shift') onMove(item.key, target.guardId, target.date);
    else onFill(item.slot, target.guardId, target.date);
  });

  return (
    <div className="overflow-x-auto rounded-2xl bg-accent">
      <table className="w-full border-separate border-spacing-0 text-[12.5px]">
        <thead>
          <tr>
            <th className="sticky left-0 z-1 min-w-[150px] bg-elevated px-3 py-2 text-left font-medium text-muted">Bảo vệ</th>
            {days.map((day) => (
              <th key={day} className="min-w-[64px] px-1 py-2 text-center font-medium text-muted">
                <div>{WEEKDAYS[(parseIsoDate(day).getDay() + 6) % 7]}</div>
                <div className="font-semibold text-main tabular-nums">{parseIsoDate(day).getDate()}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.guards.map(({ guard }) => (
            <tr key={guard.id}>
              <th className="sticky left-0 z-1 max-w-[170px] truncate border-t border-subtle bg-elevated px-3 py-1.5 text-left text-[13.5px] font-medium text-main">
                {guard.fullName ?? guard.email}
              </th>
              {days.map((day) => {
                const cell = `${guard.id}|${day}`;
                return (
                  <td
                    key={day}
                    {...drag.target(cell, { guardId: guard.id, date: day })}
                    className={clsx('border-t border-subtle p-1 align-top transition-colors', drag.isOver(cell) && 'bg-brand-soft')}
                  >
                    <div className="flex min-h-[24px] flex-col gap-0.5">
                      {isOff(guard.id, day) && (
                        <span className="rounded-md bg-success/15 px-1 py-0.5 text-center font-semibold text-success">Nghỉ</span>
                      )}
                      {result.kept
                        .filter((k) => k.guardId === guard.id && k.date === day)
                        .map((k) => (
                          <span key={k.startTime} className="rounded-md bg-main/[0.07] px-1 py-0.5 text-center text-muted tabular-nums">
                            {k.startTime}
                          </span>
                        ))}
                      {shifts
                        .filter((s) => s.guardId === guard.id && s.date === day)
                        .map((s) => (
                          <div
                            key={s.key}
                            {...drag.source({ kind: 'shift', key: s.key })}
                            title={`${s.startTime}–${s.endTime}`}
                            className={clsx(
                              'group/chip relative cursor-grab rounded-md px-1 py-0.5 text-center font-semibold active:cursor-grabbing',
                              s.endTime <= s.startTime ? 'bg-info/15 text-info' : 'bg-brand-soft text-brand',
                            )}
                          >
                            <span className="block truncate">{s.label}</span>
                            <button
                              type="button"
                              aria-label={`Bỏ ca ${s.label}`}
                              onClick={() => onRemove(s.key)}
                              className="absolute -top-1 -right-1 hidden h-4 w-4 place-items-center rounded-full bg-elevated text-muted shadow-card group-hover/chip:grid hover:text-danger"
                            >
                              <Icon name="close" size={9} strokeWidth={3} />
                            </button>
                          </div>
                        ))}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
          {open.length > 0 && (
            <tr>
              <th className="sticky left-0 z-1 border-t border-subtle bg-elevated px-3 py-1.5 text-left text-[13.5px] font-medium text-danger">
                Thiếu người
              </th>
              {days.map((day) => (
                <td key={day} className="border-t border-subtle p-1 align-top">
                  <div className="flex flex-col gap-0.5">
                    {open
                      .filter((slot) => slot.date === day)
                      .map((slot) => (
                        <div
                          key={`${slot.startTime}-${slot.label}-${slot.location ?? ''}`}
                          {...drag.source({ kind: 'slot', slot })}
                          title={`${slot.startTime}–${slot.endTime}`}
                          className="cursor-grab truncate rounded-md bg-danger/10 px-1 py-0.5 text-center font-semibold text-danger active:cursor-grabbing"
                        >
                          {slot.label}
                          {slot.missing > 1 && ` (${slot.missing})`}
                        </div>
                      ))}
                  </div>
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function LoadTable({ loads }: { loads: ReturnType<typeof guardLoads> }) {
  const columns = ['Bảo vệ', 'Số ca', 'Giờ trực', 'Chỉ tiêu', 'Ca đêm', 'Cuối tuần'];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-[14px]">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <th key={column} className={clsx('pb-2 text-[13px] font-medium text-muted', i === 0 ? 'text-left' : 'text-right')}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loads.map(({ guard, shifts, hours, targetHours, nights, weekends }) => (
            <tr key={guard.id} className="border-t border-subtle">
              <td className="max-w-[220px] truncate py-2 font-medium text-main">{guard.fullName ?? guard.email}</td>
              {[shifts, hours, targetHours, nights, weekends].map((value, i) => (
                <td key={columns[i + 1]} className="py-2 text-right text-body tabular-nums">
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function warningText({ shortRest, overWeek, peakWeekHours }: ReturnType<typeof ruleWarnings>, rules: ScheduleRules): string {
  const parts: string[] = [];
  if (overWeek > 0) parts.push(`${overWeek} bảo vệ vượt ${rules.maxHoursPerWeek} giờ một tuần, cao nhất ${peakWeekHours} giờ`);
  if (shortRest > 0) parts.push(`${shortRest} lần nghỉ giữa ca dưới ${rules.minRestHours} giờ`);
  return parts.join(', ');
}

interface AutoSchedulePreviewProps extends Omit<EditorProps, 'open'> {
  edits: number;
  rules: ScheduleRules;
  fairShare: boolean;
}

// ============================================================
// AutoSchedulePreview - bước 2: phương án chưa ghi, admin xem kết quả, sửa tay rồi mới áp dụng.
// Số liệu tính lại theo bản đang sửa; điểm phạt chỉ server tính được nên sửa xong thì thay bằng số lần sửa.
// ============================================================
export function AutoSchedulePreview({ edits, rules, fairShare, ...editor }: AutoSchedulePreviewProps) {
  const { result, shifts } = editor;
  const { baseline, optimized, totalSlots } = result;
  const open = useMemo(() => openSlots(result, shifts), [result, shifts]);
  const loads = useMemo(() => guardLoads(result, shifts), [result, shifts]);
  const warnings = useMemo(() => ruleWarnings(result, shifts, rules), [result, shifts, rules]);
  const missing = open.reduce((sum, slot) => sum + slot.missing, 0);
  const shortOfGuards = result.requiredGuards > result.guards.length;
  const warning = warningText(warnings, rules);

  if (totalSlots === 0) {
    return (
      <div className="rounded-2xl bg-accent px-4 py-6 text-center text-[15px] font-medium text-main">
        Kỳ này đã đủ ca, không cần xếp thêm.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Độ phủ" value={`${totalSlots - missing}/${totalSlots}`} baseline={`Tham lam: ${totalSlots - baseline.unfilled}/${totalSlots}`} />
        <Stat label="Lệch giờ trực" value={`${spread(loads.map((l) => l.hours))} giờ`} baseline={`Tham lam: ${baseline.hoursSpread} giờ`} />
        <Stat label="Lệch ca đêm" value={`${spread(loads.map((l) => l.nights))} ca`} baseline={`Tham lam: ${baseline.nightSpread} ca`} />
        {edits > 0 ? (
          <Stat label="Đã sửa tay" value={`${edits} lần`} />
        ) : (
          <Stat label="Giảm điểm phạt" value={`${result.improvementPercent}%`} baseline={`${baseline.cost} → ${optimized.cost}`} />
        )}
      </div>

      {fairShare && (
        <div className="rounded-2xl bg-brand-soft px-4 py-3 text-[14px] font-medium text-main">
          Đã chia đều ca cho {result.guards.length} bảo vệ{warning ? `: ${warning}.` : '.'}
        </div>
      )}

      {!fairShare && warning && <div className="rounded-2xl bg-warning/12 px-4 py-3 text-[14px] font-medium text-warning">{warning}.</div>}

      {missing > 0 && (
        <div className="rounded-2xl bg-warning/12 px-4 py-3 text-[14px] font-medium text-warning">
          <p>
            Còn {missing} lượt ca chưa có người.{' '}
            {shortOfGuards ? `Cần ít nhất ${result.requiredGuards} bảo vệ.` : 'Thêm bảo vệ hoặc nới ràng buộc để phủ hết.'}
          </p>
          <p className="mt-1 font-normal">
            {open
              .slice(0, MAX_UNFILLED_SHOWN)
              .map((u) => `${formatIsoDate(u.date)} ${u.label}${u.missing > 1 ? ` (${u.missing})` : ''}`)
              .join(', ')}
            {open.length > MAX_UNFILLED_SHOWN && ` và ${open.length - MAX_UNFILLED_SHOWN} ca khác`}
          </p>
        </div>
      )}

      {result.replacedCount > 0 && (
        <div className="rounded-2xl bg-warning/12 px-4 py-3 text-[14px] font-medium text-warning">
          Áp dụng sẽ thay {result.replacedCount} ca thường chưa diễn ra trong kỳ.
        </div>
      )}

      <p className="text-[13.5px] text-muted">Kéo ca sang ô khác để đổi người hoặc ngày, kéo từ dòng Thiếu người để bổ sung.</p>
      <ProposalGrid {...editor} open={open} />
      <LoadTable loads={loads} />

      <p className="text-[12.5px] text-muted tabular-nums">
        Simulated Annealing, {result.iterations.toLocaleString('vi-VN')} vòng lặp trong {(result.durationMs / 1000).toLocaleString('vi-VN')} giây, seed{' '}
        {result.seed}
      </p>
    </div>
  );
}
