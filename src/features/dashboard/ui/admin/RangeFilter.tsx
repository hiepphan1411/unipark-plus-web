import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import { DateRangePicker } from '@shared/ui/DateRangePicker';
import { formatRange, lastDays, type DateRange } from '@shared/utils/date-range.utils';
import type { DashboardRangeDays } from '@shared/models/dashboard.model';

export type DashboardPeriod =
  | { kind: 'preset'; days: DashboardRangeDays }
  | { kind: 'custom'; range: DateRange };

const PRESETS: DashboardRangeDays[] = [7, 30, 90];
/** Khớp MAX_CUSTOM_RANGE_DAYS ở BE */
const MAX_CUSTOM_DAYS = 366;

// ============================================================
// RangeFilter - 7/30/90 ngày + "Tùy chỉnh" mở DateRangePicker dùng chung, chung 1 nhóm nút
// ============================================================
export function RangeFilter({ value, onChange }: { value: DashboardPeriod; onChange: (p: DashboardPeriod) => void }) {
  const isCustom = value.kind === 'custom';
  const current = isCustom ? value.range : lastDays(value.days);

  return (
    <div className="inline-flex flex-wrap items-center gap-0.5 rounded-full bg-accent p-[3px]">
      {PRESETS.map((days) => (
        <button
          key={days}
          type="button"
          onClick={() => onChange({ kind: 'preset', days })}
          className={clsx(
            'h-8 rounded-full px-3.5 text-[13.5px] font-semibold tracking-[-.01em] transition-[background-color,color,box-shadow] duration-200 ease-expo',
            value.kind === 'preset' && value.days === days
              ? 'bg-elevated text-main shadow-thumb'
              : 'text-muted hover:text-main',
          )}
        >
          {days} ngày
        </button>
      ))}
      <DateRangePicker
        value={current}
        maxDays={MAX_CUSTOM_DAYS}
        onChange={(range) => onChange({ kind: 'custom', range })}
        trigger={(open) => (
          <span
            className={clsx(
              'flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold tracking-[-.01em] transition-[background-color,color,box-shadow] duration-200 ease-expo',
              isCustom || open ? 'bg-elevated text-main shadow-thumb' : 'text-muted hover:text-main',
            )}
          >
            <Icon name="cal" size={15} strokeWidth={2} className={clsx(isCustom && 'text-brand')} />
            {isCustom ? formatRange(value.range) : 'Tùy chỉnh'}
            <Icon name="chevronDown" size={13} strokeWidth={2.4} />
          </span>
        )}
      />
    </div>
  );
}
