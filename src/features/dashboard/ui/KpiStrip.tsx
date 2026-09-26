import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';

type Tone = 'brand' | 'info' | 'warning' | 'danger' | 'success';

const TONE_TEXT: Record<Tone, string> = {
  brand: 'text-brand',
  info: 'text-info',
  warning: 'text-warning',
  danger: 'text-danger',
  success: 'text-success',
};

// Sparkline SVG thuần - xu hướng trong kỳ, không trục, không tương tác (số đã nằm ngay trên)
function Sparkline({ values, tone }: { values: number[]; tone: Tone }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => [
    (i / (values.length - 1)) * 100,
    28 - ((v - min) / span) * 24 - 2,
  ]);
  const line = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden className={clsx('h-7 w-full', TONE_TEXT[tone])}>
      <polygon points={`0,28 ${line} 100,28`} className="fill-current opacity-10" />
      <polyline
        points={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export interface KpiProps {
  label: string;
  value: string;
  icon: IconName;
  tone?: Tone;
  /** % so với kỳ trước; null = kỳ trước không có dữ liệu */
  delta?: number | null;
  /** Vi phạm tăng là xấu - đảo màu delta */
  upIsGood?: boolean;
  /** Chuỗi giá trị theo ngày/giờ để vẽ sparkline */
  trend?: number[];
  hint?: string;
  /** Chấm nhấp nháy khi có việc cần xử lý ngay */
  alert?: boolean;
  onClick?: () => void;
}

function DeltaBadge({ delta, upIsGood }: { delta: number | null; upIsGood: boolean }) {
  if (delta === null) return <span className="text-[11px] text-muted">mới</span>;
  const good = delta === 0 || delta > 0 === upIsGood;
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-0.5 text-[11.5px] font-semibold',
        good ? 'text-success' : 'text-danger',
      )}
      title="So với kỳ trước cùng độ dài"
    >
      <Icon name={delta >= 0 ? 'trendUp' : 'trendDown'} size={12} strokeWidth={2.4} />
      {Math.abs(delta).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%
    </span>
  );
}

export function Kpi({ label, value, icon, tone = 'brand', delta, upIsGood = true, trend, hint, alert, onClick }: KpiProps) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={clsx(
        'group flex min-w-0 flex-col gap-1.5 px-4 py-3.5 text-left',
        onClick && 'transition-colors duration-200 hover:bg-accent/70 focus-visible:bg-accent/70 focus-visible:outline-none',
      )}
    >
      <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
        <Icon name={icon} size={13} strokeWidth={2} className={TONE_TEXT[tone]} />
        <span className="min-w-0 truncate">{label}</span>
        {alert && <span className="ml-auto h-1.5 w-1.5 shrink-0 animate-status-pulse rounded-full bg-danger" />}
        {onClick && !alert && (
          <Icon name="chevronRight" size={13} className="ml-auto shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
        )}
      </span>
      <span className="flex items-baseline gap-2">
        <span className="truncate text-[22px] leading-tight font-bold tracking-[-.02em] text-main">{value}</span>
        {delta !== undefined && <DeltaBadge delta={delta} upIsGood={upIsGood} />}
      </span>
      {trend ? (
        <Sparkline values={trend} tone={tone} />
      ) : (
        hint && <span className="truncate text-[11.5px] text-muted">{hint}</span>
      )}
    </Wrapper>
  );
}

// ============================================================
// KpiStrip - một khung duy nhất chia ô bằng đường kẻ mảnh, gọn hơn nhiều thẻ rời
// ============================================================
export function KpiStrip({ children, columns }: { children: ReactNode; columns: 4 | 5 }) {
  return (
    <div
      className={clsx(
        // Đường kẻ giữa các ô: gap 1px để lộ nền màu viền phía sau
        'grid gap-px overflow-hidden rounded-2xl border border-subtle bg-subtle shadow-card [&>*]:bg-surface',
        'grid-cols-1 sm:grid-cols-2',
        columns === 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-5',
      )}
    >
      {children}
    </div>
  );
}
