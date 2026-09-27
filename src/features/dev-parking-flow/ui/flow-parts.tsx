import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';

/** Nút chạy luồng test - nổi bật, có trạng thái đang chạy. */
export function RunButton({
  icon,
  label,
  runningLabel,
  isRunning,
  disabled,
  onClick,
}: {
  icon: IconName;
  label: string;
  runningLabel: string;
  isRunning: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled || isRunning}
      onClick={onClick}
      className={clsx(
        'flex h-12 items-center justify-center gap-2.5 rounded-2xl bg-ink px-5 text-[15px] font-bold text-on-ink shadow-lift-ink',
        'transition-[transform,background-color,opacity] duration-300 ease-expo',
        'hover:-translate-y-0.5 hover:bg-ink-soft active:translate-y-0',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0',
      )}
    >
      <Icon name={isRunning ? 'refresh' : icon} size={18} className={clsx(isRunning && 'animate-spin')} />
      {isRunning ? runningLabel : label}
    </button>
  );
}

/** 1 dòng nhãn - giá trị trong popup kết quả. */
export function ResultRow({ label, value, strong }: { label: string; value: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className={clsx('text-right', strong ? 'text-base font-extrabold text-main' : 'font-semibold text-main')}>
        {value}
      </dd>
    </div>
  );
}
