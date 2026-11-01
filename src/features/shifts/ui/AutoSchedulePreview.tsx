import { useMemo } from 'react';
import { clsx } from 'clsx';
import { addDays, formatIsoDate, parseIsoDate, rangeLength } from '@shared/utils/date-range.utils';
import type { AutoScheduleResult } from '@shared/models/admin.model';
import { WEEKDAYS } from '../libs/auto-schedule';

const MAX_UNFILLED_SHOWN = 6;

function Stat({ label, value, baseline }: { label: string; value: string; baseline?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-2xl bg-accent px-4 py-3">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <span className="text-[22px] leading-tight font-bold tracking-[-.02em] text-main tabular-nums">{value}</span>
      {baseline && <span className="text-[12.5px] text-muted tabular-nums">{baseline}</span>}
    </div>
  );
}

// Lịch dạng bảo vệ × ngày: ca mới theo tên ca, ca đang giữ theo giờ, cột đầu ghim khi cuộn ngang
function ProposalGrid({ result }: { result: AutoScheduleResult }) {
  const days = useMemo(
    () => Array.from({ length: rangeLength(result) }, (_, i) => addDays(result.from, i)),
    [result],
  );
  const missingByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of result.unfilled) map.set(item.date, (map.get(item.date) ?? 0) + item.missing);
    return map;
  }, [result]);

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
              {days.map((day) => (
                <td key={day} className="border-t border-subtle p-1 align-top">
                  <div className="flex flex-col gap-0.5">
                    {result.kept
                      .filter((k) => k.guardId === guard.id && k.date === day)
                      .map((k) => (
                        <span key={k.startTime} className="rounded-md bg-main/[0.07] px-1 py-0.5 text-center text-muted tabular-nums">
                          {k.startTime}
                        </span>
                      ))}
                    {result.proposals
                      .filter((p) => p.guardId === guard.id && p.date === day)
                      .map((p) => (
                        <span
                          key={`${p.startTime}-${p.label}`}
                          className={clsx(
                            'truncate rounded-md px-1 py-0.5 text-center font-semibold',
                            p.endTime <= p.startTime ? 'bg-info/15 text-info' : 'bg-brand-soft text-brand',
                          )}
                        >
                          {p.label}
                        </span>
                      ))}
                  </div>
                </td>
              ))}
            </tr>
          ))}
          {result.unfilled.length > 0 && (
            <tr>
              <th className="sticky left-0 z-1 border-t border-subtle bg-elevated px-3 py-1.5 text-left text-[13.5px] font-medium text-danger">
                Thiếu người
              </th>
              {days.map((day) => (
                <td key={day} className="border-t border-subtle p-1 text-center font-semibold text-danger tabular-nums">
                  {missingByDay.get(day) ?? ''}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function LoadTable({ result }: { result: AutoScheduleResult }) {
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
          {result.guards.map(({ guard, shifts, hours, targetHours, nights, weekends }) => (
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

// ============================================================
// AutoSchedulePreview - bước 2: phương án chưa ghi, admin xem kết quả tối ưu rồi mới áp dụng
// ============================================================
export function AutoSchedulePreview({ result }: { result: AutoScheduleResult }) {
  const { baseline, optimized, unfilled, totalSlots } = result;
  const missing = optimized.unfilled;
  const shortOfGuards = result.requiredGuards > result.guards.length;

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
        <Stat label="Độ phủ" value={`${result.filledSlots}/${totalSlots}`} baseline={`Tham lam: ${totalSlots - baseline.unfilled}/${totalSlots}`} />
        <Stat label="Lệch giờ trực" value={`${optimized.hoursSpread} giờ`} baseline={`Tham lam: ${baseline.hoursSpread} giờ`} />
        <Stat label="Lệch ca đêm" value={`${optimized.nightSpread} ca`} baseline={`Tham lam: ${baseline.nightSpread} ca`} />
        <Stat label="Giảm điểm phạt" value={`${result.improvementPercent}%`} baseline={`${baseline.cost} → ${optimized.cost}`} />
      </div>

      {missing > 0 && (
        <div className="rounded-2xl bg-warning/12 px-4 py-3 text-[14px] font-medium text-warning">
          <p>
            Còn {missing} lượt ca chưa có người.{' '}
            {shortOfGuards ? `Cần ít nhất ${result.requiredGuards} bảo vệ.` : 'Thêm bảo vệ hoặc nới ràng buộc để phủ hết.'}
          </p>
          <p className="mt-1 font-normal">
            {unfilled
              .slice(0, MAX_UNFILLED_SHOWN)
              .map((u) => `${formatIsoDate(u.date)} ${u.label}${u.missing > 1 ? ` (${u.missing})` : ''}`)
              .join(', ')}
            {unfilled.length > MAX_UNFILLED_SHOWN && ` và ${unfilled.length - MAX_UNFILLED_SHOWN} ca khác`}
          </p>
        </div>
      )}

      {result.replacedCount > 0 && (
        <div className="rounded-2xl bg-warning/12 px-4 py-3 text-[14px] font-medium text-warning">
          Áp dụng sẽ thay {result.replacedCount} ca thường chưa diễn ra trong kỳ.
        </div>
      )}

      <ProposalGrid result={result} />
      <LoadTable result={result} />

      <p className="text-[12.5px] text-muted tabular-nums">
        Simulated Annealing, {result.iterations.toLocaleString('vi-VN')} vòng lặp trong {(result.durationMs / 1000).toLocaleString('vi-VN')} giây, seed{' '}
        {result.seed}
      </p>
    </div>
  );
}
