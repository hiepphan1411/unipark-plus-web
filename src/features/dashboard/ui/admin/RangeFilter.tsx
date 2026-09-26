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
    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-subtle bg-accent p-1">
      {PRESETS.map((days) => (
        <button
          key={days}
          type="button"
          onClick={() => onChange({ kind: 'preset', days })}
          className={clsx(
            'rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors duration-150',
            value.kind === 'preset' && value.days === days
              ? 'bg-surface text-main shadow-card'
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
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors duration-150',
              isCustom || open ? 'bg-surface text-main shadow-card' : 'text-muted hover:text-main',
            )}
          >
            <Icon name="cal" size={14} strokeWidth={2} />
            {isCustom ? formatRange(value.range) : 'Tùy chỉnh'}
            <Icon name="chevronDown" size={13} strokeWidth={2.2} />
          </span>
        )}
      />
    </div>
  );
}
