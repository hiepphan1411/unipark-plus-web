import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';

// ============================================================
// StatCard — thẻ thống kê tái sử dụng cho dashboard
//
// Dùng token hệ thống, animation fade-in-up khi mount.
// ============================================================
interface StatCardProps {
  icon: IconName;
  label: string;
  value: string | number;
  /** Xu hướng tăng/giảm so với kỳ trước */
  trend?: 'up' | 'down' | 'neutral';
  trendLabel?: string;
  tone?: 'brand' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
  /** Nội dung phụ phía dưới (badge, progress bar...) */
  aside?: ReactNode;
}

const TONE_ICON_BG: Record<NonNullable<StatCardProps['tone']>, string> = {
  brand: 'bg-brand-soft text-brand',
  success: 'bg-[rgba(16,185,129,.12)] text-success',
  warning: 'bg-[rgba(245,158,11,.12)] text-warning',
  danger: 'bg-[rgba(239,68,68,.12)] text-danger',
  info: 'bg-[rgba(59,130,246,.12)] text-info',
};

const TREND_COLORS = {
  up: 'text-success',
  down: 'text-danger',
  neutral: 'text-muted',
} as const;

export function StatCard({
  icon,
  label,
  value,
  trend,
  trendLabel,
  tone = 'brand',
  className,
  aside,
}: StatCardProps) {
  return (
    <div
      className={clsx(
        'flex items-start gap-3.5 rounded-2xl border border-subtle bg-surface p-4 shadow-card',
        'transition-shadow duration-200 hover:shadow-card-hover',
        'animate-fade-in-up',
        className,
      )}
    >
      <span
        className={clsx(
          'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
          TONE_ICON_BG[tone],
        )}
      >
        <Icon name={icon} size={20} strokeWidth={1.7} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="mb-0.5 truncate text-xs font-medium text-muted">{label}</p>
        <p className="text-xl font-bold tracking-[-.02em] text-main">{value}</p>
        {(trend || trendLabel) && (
          <p className={clsx('mt-1 text-xs font-semibold', TREND_COLORS[trend ?? 'neutral'])}>
            {trend === 'up' && '↑ '}
            {trend === 'down' && '↓ '}
            {trendLabel}
          </p>
        )}
        {aside}
      </div>
    </div>
  );
}
