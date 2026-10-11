import type { ReactNode } from 'react';
import { clsx } from 'clsx';

export type ChipTone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger';

// Cùng tông với Badge bên mobile: nền màu trạng thái nhạt, chữ đậm cùng màu
const TONE: Record<ChipTone, string> = {
  neutral: 'bg-accent text-muted',
  brand: 'bg-brand-soft text-brand',
  info: 'bg-info/12 text-info',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/12 text-danger',
};

// Nhãn trạng thái nhỏ - luôn kèm chữ, không dùng màu đơn độc để mang nghĩa
export function Chip({ tone = 'neutral', children, dot }: { tone?: ChipTone; children: ReactNode; dot?: boolean }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-[9px] py-[3px] text-[12px] leading-4 font-semibold whitespace-nowrap',
        TONE[tone],
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/**
 * Segmented control kiểu iOS: rãnh xám, con trượt nổi màu thẻ. Dùng cho lọc trạng thái,
 * chế độ xem. Mỗi nút cùng một hàng - danh sách dài thì vẫn xuống dòng được.
 */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  size = 'md',
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <div role="tablist" className="inline-flex flex-wrap gap-0.5 rounded-full bg-accent p-[3px]">
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={clsx(
              'rounded-full font-semibold tracking-[-.01em] whitespace-nowrap',
              'transition-[background-color,color,box-shadow] duration-200 ease-expo',
              size === 'sm' ? 'h-7 px-3 text-[13px]' : 'h-8 px-3.5 text-[13.5px]',
              active ? 'bg-elevated text-main shadow-thumb' : 'text-muted hover:text-main',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** Hộp báo lỗi API dùng chung */
export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger" role="alert">
      {message}
    </div>
  );
}
