import type { ReactNode } from 'react';
import { clsx } from 'clsx';

// ============================================================
// StatusBadge — badge trạng thái tái sử dụng
// ============================================================
interface StatusBadgeProps {
  tone: 'success' | 'warning' | 'danger' | 'info' | 'brand' | 'neutral';
  children: ReactNode;
  /** Chấm nhỏ ở đầu */
  dot?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const TONE_MAP = {
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  info: 'badge-info',
  brand: 'badge-primary',
  neutral: 'border-subtle bg-accent text-muted',
} as const;

export function StatusBadge({ tone, children, dot, size = 'md', className }: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        'badge',
        TONE_MAP[tone],
        size === 'sm' && 'px-1.5 py-px text-[10px]',
        className,
      )}
    >
      {dot && (
        <span
          className={clsx(
            'inline-block h-1.5 w-1.5 rounded-full',
            tone === 'success' && 'bg-success',
            tone === 'warning' && 'bg-warning',
            tone === 'danger' && 'bg-danger',
            tone === 'info' && 'bg-info',
            tone === 'brand' && 'bg-brand',
            tone === 'neutral' && 'bg-muted',
          )}
        />
      )}
      {children}
    </span>
  );
}
