import type { ReactNode } from 'react';
import { clsx } from 'clsx';

export type ChipTone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger';

const TONE: Record<ChipTone, string> = {
  neutral: 'bg-accent text-muted',
  brand: 'bg-brand-soft text-brand',
  info: 'bg-info/10 text-info',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-danger/10 text-danger',
};

// Nhãn trạng thái nhỏ - luôn kèm chữ, không dùng màu đơn độc để mang nghĩa
export function Chip({ tone = 'neutral', children, dot }: { tone?: ChipTone; children: ReactNode; dot?: boolean }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap',
        TONE[tone],
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/** Nhóm nút chọn 1 trong nhiều giá trị (lọc trạng thái, chế độ xem) */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl border border-subtle bg-accent p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={clsx(
            'rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors duration-150',
            value === option.value ? 'bg-surface text-main shadow-card' : 'text-muted hover:text-main',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Hộp báo lỗi API dùng chung */
export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-danger/20 bg-danger/10 px-3.5 py-2.5 text-sm text-danger" role="alert">
      {message}
    </div>
  );
}
