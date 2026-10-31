import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import { KPI_SKIN, type KpiCardStyle } from '../libs/revenue-card.store';
import { KpiCardBackground } from './KpiCardSkin';

type Tone = 'brand' | 'info' | 'warning' | 'danger' | 'success';

const TONE_TEXT: Record<Tone, string> = {
  brand: 'text-brand',
  info: 'text-info',
  warning: 'text-warning',
  danger: 'text-danger',
  success: 'text-success',
};

// Sparkline SVG thuần - xu hướng trong kỳ, không trục, không tương tác (số đã nằm ngay trên)
function Sparkline({ values, className }: { values: number[]; className: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => [(i / (values.length - 1)) * 100, 30 - ((v - min) / span) * 25 - 2.5]);
  const line = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden className={clsx('mt-auto h-8 w-full', className)}>
      <polygon points={`0,30 ${line} 100,30`} className="fill-current opacity-[0.12]" />
      <polyline
        points={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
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
  /** Thẻ tóm tắt nổi bật: nền màu nhấn + hoa văn vòng tròn (FeatureCard "accent" bên mobile) */
  featured?: boolean;
  /** Kiểu nền khác của thẻ nổi bật, ưu tiên hơn `featured` */
  cardStyle?: KpiCardStyle;
  onClick?: () => void;
}

function DeltaBadge({ delta, upIsGood, chip }: { delta: number | null; upIsGood: boolean; chip?: string }) {
  if (delta === null) {
    return <span className={clsx('rounded-full px-2 py-0.5 text-[11.5px] font-semibold', chip ?? 'bg-accent text-muted')}>Mới</span>;
  }
  const good = delta === 0 || delta > 0 === upIsGood;
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums',
        chip ?? (good ? 'bg-success/15 text-success' : 'bg-danger/12 text-danger'),
      )}
      title="So với kỳ trước cùng độ dài"
    >
      <Icon name={delta >= 0 ? 'trendUp' : 'trendDown'} size={12} strokeWidth={2.4} />
      {Math.abs(delta).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%
    </span>
  );
}

export function Kpi({ label, value, tone = 'brand', delta, upIsGood = true, trend, hint, alert, featured, cardStyle, onClick }: KpiProps) {
  const Wrapper = onClick ? 'button' : 'div';
  const style = cardStyle ?? (featured ? 'accent' : null);
  const skin = style ? KPI_SKIN[style] : null;
  return (
    <Wrapper
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={clsx(
        'group relative isolate flex min-h-[124px] min-w-0 flex-col gap-1 overflow-hidden rounded-[22px] p-4 text-left',
        skin ? [skin.surface, skin.text] : 'bg-surface shadow-card',
        onClick && 'transition-[transform,box-shadow] duration-300 ease-expo hover:-translate-y-0.5 hover:shadow-raised active:scale-[.985]',
      )}
    >
      {style && <KpiCardBackground style={style} />}
      <span className={clsx('flex items-center gap-1.5 text-[13px] font-medium', skin?.muted ?? 'text-muted')}>
        <span className="min-w-0 truncate">{label}</span>
        {alert && <span className="ml-auto h-2 w-2 shrink-0 animate-status-pulse rounded-full bg-danger" />}
        {onClick && !alert && (
          <Icon
            name="chevronRight"
            size={15}
            strokeWidth={2.2}
            className="ml-auto shrink-0 text-faint transition-transform duration-300 ease-expo group-hover:translate-x-0.5 group-hover:text-muted"
          />
        )}
      </span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className={clsx(
            'truncate text-[26px] leading-tight font-bold tracking-[-.03em] tabular-nums',
            skin?.text ?? 'text-main',
          )}
        >
          {value}
        </span>
        {delta !== undefined && <DeltaBadge delta={delta} upIsGood={upIsGood} chip={skin?.chip} />}
      </span>
      {trend ? (
        <Sparkline values={trend} className={skin?.text ?? TONE_TEXT[tone]} />
      ) : (
        hint && <span className={clsx('mt-auto truncate text-[12.5px]', skin?.muted ?? 'text-muted')}>{hint}</span>
      )}
    </Wrapper>
  );
}

// ============================================================
// KpiStrip - hàng thẻ thống kê rời bo 22px như StatCard bên mobile
// ============================================================
export function KpiStrip({ children, columns }: { children: ReactNode; columns: 4 | 5 }) {
  return (
    <div
      className={clsx(
        'grid grid-cols-1 gap-3 sm:grid-cols-2',
        columns === 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-5',
      )}
    >
      {children}
    </div>
  );
}
