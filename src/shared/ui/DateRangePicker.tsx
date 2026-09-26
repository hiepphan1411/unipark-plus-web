import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from './layout/Icon';
import {
  DEFAULT_RANGE_PRESETS,
  formatRange,
  monthGrid,
  parseIsoDate,
  rangeLength,
  todayIso,
  type DateRange,
  type DateRangePreset,
} from '../utils/date-range.utils';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

interface DateRangePickerProps {
  value: DateRange | null;
  onChange: (range: DateRange) => void;
  /** Nội dung nút mở - mặc định hiện khoảng đang chọn */
  trigger?: (open: boolean) => ReactNode;
  presets?: DateRangePreset[];
  /** Giới hạn độ dài khoảng (ngày) - khớp giới hạn của API */
  maxDays?: number;
  /** Không cho chọn sau ngày này, mặc định hôm nay */
  maxDate?: string;
  align?: 'left' | 'right';
}

function MonthView({
  year,
  month,
  draft,
  hover,
  maxDate,
  onPick,
  onHover,
}: {
  year: number;
  month: number;
  draft: { from: string | null; to: string | null };
  hover: string | null;
  maxDate: string;
  onPick: (iso: string) => void;
  onHover: (iso: string | null) => void;
}) {
  const today = todayIso();
  // Đang chọn dở (mới có ngày đầu) thì xem trước khoảng tới ngày đang rê chuột
  const end = draft.to ?? (draft.from && hover ? hover : null);
  const [lo, hi] = draft.from && end ? [draft.from, end].sort() : [draft.from, draft.from];
  const title = new Date(year, month, 1).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });

  return (
    <div className="w-[252px]">
      <p className="mb-2 text-center text-sm font-semibold text-main capitalize">{title}</p>
      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1 text-[11px] font-semibold text-muted">
            {day}
          </span>
        ))}
        {monthGrid(year, month).map((iso, index) => {
          if (!iso) return <span key={`e${index}`} />;
          const disabled = iso > maxDate;
          const inRange = !!lo && !!hi && iso >= lo && iso <= hi;
          const isEdge = iso === lo || iso === hi;
          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              onClick={() => onPick(iso)}
              onMouseEnter={() => onHover(iso)}
              className={clsx(
                'relative h-9 text-[13px] outline-none transition-colors duration-150',
                'focus-visible:ring-2 focus-visible:ring-brand/60',
                inRange && !isEdge && 'bg-brand-soft text-main',
                iso === lo && hi !== lo && 'rounded-l-lg',
                iso === hi && hi !== lo && 'rounded-r-lg',
                isEdge ? 'rounded-lg bg-brand font-semibold text-on-ink' : 'rounded-lg text-body hover:bg-accent',
                inRange && !isEdge && 'rounded-none',
                disabled && 'cursor-not-allowed text-muted/40 hover:bg-transparent',
                iso === today && !isEdge && 'font-bold text-brand',
              )}
            >
              {parseIsoDate(iso).getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================
// DateRangePicker - bộ chọn khoảng ngày dùng chung (thay cho input date mặc định của trình duyệt):
// preset nhanh + lịch 2 tháng, bấm ngày đầu rồi ngày cuối, Áp dụng mới đổi giá trị thật
// ============================================================
export function DateRangePicker({
  value,
  onChange,
  trigger,
  presets = DEFAULT_RANGE_PRESETS,
  maxDays,
  maxDate = todayIso(),
  align = 'left',
}: DateRangePickerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ from: string | null; to: string | null }>({ from: null, to: null });
  const [hover, setHover] = useState<string | null>(null);
  // Tháng đang xem ở cột trái (cột phải = tháng kế tiếp)
  const [view, setView] = useState(() => {
    const base = parseIsoDate(value?.to ?? maxDate);
    return { year: base.getFullYear(), month: base.getMonth() - 1 };
  });

  const openPicker = () => {
    setDraft(value ? { ...value } : { from: null, to: null });
    const base = parseIsoDate(value?.to ?? maxDate);
    setView({ year: base.getFullYear(), month: base.getMonth() - 1 });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const pick = (iso: string) => {
    if (!draft.from || draft.to) {
      setDraft({ from: iso, to: null });
      return;
    }
    const [from, to] = [draft.from, iso].sort();
    setDraft({ from, to });
  };

  const complete = draft.from && draft.to ? { from: draft.from, to: draft.to } : null;
  const tooLong = !!complete && !!maxDays && rangeLength(complete) > maxDays;

  const apply = (range: DateRange) => {
    onChange(range);
    setOpen(false);
  };

  const shiftMonth = (delta: number) =>
    setView((v) => {
      const date = new Date(v.year, v.month + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });

  const left = new Date(view.year, view.month, 1);
  const right = new Date(view.year, view.month + 1, 1);
  const canGoNext = `${right.getFullYear()}-${String(right.getMonth() + 1).padStart(2, '0')}` < maxDate.slice(0, 7);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openPicker())}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="block rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        {trigger ? (
          trigger(open)
        ) : (
          <span className="flex h-9 items-center gap-2 rounded-xl border border-subtle bg-surface px-3 text-sm text-body hover:border-strong">
            <Icon name="cal" size={15} />
            {value ? formatRange(value) : 'Chọn khoảng thời gian'}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Chọn khoảng thời gian"
          className={clsx(
            'absolute top-full z-45 mt-2 flex max-w-[calc(100vw-2rem)] animate-palette-in flex-col overflow-hidden rounded-2xl border border-subtle bg-surface shadow-palette md:flex-row',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          <ul className="flex shrink-0 gap-1 overflow-x-auto border-b border-subtle p-2 md:w-[148px] md:flex-col md:border-r md:border-b-0">
            {presets.map((preset) => {
              const range = preset.range();
              const active = !!complete && complete.from === range.from && complete.to === range.to;
              return (
                <li key={preset.label}>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...range })}
                    className={clsx(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] whitespace-nowrap transition-colors',
                      active ? 'bg-brand-soft font-semibold text-brand' : 'text-body hover:bg-accent',
                    )}
                  >
                    {preset.label}
                    {active && <Icon name="check" size={14} strokeWidth={2.6} />}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col p-4" onMouseLeave={() => setHover(null)}>
            <div className="relative flex gap-6">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Tháng trước"
                className="absolute top-0 left-0 grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-accent hover:text-main"
              >
                <Icon name="chevronLeft" size={15} />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                disabled={!canGoNext}
                aria-label="Tháng sau"
                className="absolute top-0 right-0 grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-accent hover:text-main disabled:opacity-30"
              >
                <Icon name="chevronRight" size={15} />
              </button>
              {[left, right].map((month, index) => (
                <div key={month.getTime()} className={clsx(index === 1 && 'hidden md:block')}>
                  <MonthView
                    year={month.getFullYear()}
                    month={month.getMonth()}
                    draft={draft}
                    hover={hover}
                    maxDate={maxDate}
                    onPick={pick}
                    onHover={setHover}
                  />
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-subtle pt-3">
              <span className={clsx('min-w-0 flex-1 text-xs', tooLong ? 'text-danger' : 'text-muted')}>
                {complete
                  ? tooLong
                    ? `Tối đa ${maxDays} ngày - đang chọn ${rangeLength(complete)} ngày`
                    : `${formatRange(complete)} · ${rangeLength(complete)} ngày`
                  : draft.from
                    ? 'Chọn ngày kết thúc'
                    : 'Chọn ngày bắt đầu'}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-1.5 text-sm font-semibold text-muted hover:bg-accent hover:text-main"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={!complete || tooLong}
                onClick={() => complete && apply(complete)}
                className="rounded-lg bg-brand px-3.5 py-1.5 text-sm font-semibold text-on-ink transition-colors hover:bg-brand-dark disabled:opacity-40"
              >
                Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
