import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import { KPI_CARD_STYLES, KPI_SKIN, useRevenueCardStore } from '../../libs/revenue-card.store';
import { KpiCardBackground } from '../KpiCardSkin';
import { Kpi, type KpiProps } from '../KpiStrip';

// ============================================================
// RevenueKpi - thẻ Doanh thu đổi được kiểu nền. Nút đổi kiểu nằm ngoài thẻ vì thẻ overflow-hidden
// sẽ cắt mất bảng chọn.
// ============================================================
export function RevenueKpi(props: Omit<KpiProps, 'featured' | 'cardStyle'>) {
  const style = useRevenueCardStore((s) => s.style);
  const setStyle = useRevenueCardStore((s) => s.setStyle);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={clsx('group/revenue relative grid min-w-0', open && 'z-30')}>
      <Kpi {...props} cardStyle={style} />

      <button
        type="button"
        id="revenue-card-style-trigger"
        aria-label="Đổi kiểu thẻ doanh thu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={clsx(
          'absolute top-2.5 right-2.5 grid h-7 w-7 place-items-center rounded-full',
          'transition-[opacity,transform] duration-200 ease-expo active:scale-90',
          'group-hover/revenue:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100',
          KPI_SKIN[style].chip,
          open ? 'opacity-100' : 'opacity-0',
        )}
      >
        <Icon name="palette" size={15} strokeWidth={2} />
      </button>

      {open && (
        <div
          role="radiogroup"
          aria-label="Kiểu thẻ doanh thu"
          className="glass-strong absolute top-full left-0 mt-2 grid w-[300px] max-w-[calc(100vw-2.5rem)] animate-palette-in grid-cols-3 gap-2.5 rounded-[22px] p-3"
        >
          {KPI_CARD_STYLES.map((option) => {
            const active = option.id === style;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setStyle(option.id)}
                className="group flex min-w-0 flex-col gap-1.5 text-left"
              >
                <span
                  className={clsx(
                    'relative isolate block aspect-[3/2] overflow-hidden rounded-[12px] outline-2 outline-offset-2',
                    'transition-[outline-color,transform] duration-200 ease-expo group-active:scale-[.96]',
                    KPI_SKIN[option.id].surface,
                    active ? 'outline-brand' : 'outline-transparent',
                  )}
                >
                  <KpiCardBackground style={option.id} />
                </span>
                <span className={clsx('truncate px-0.5 text-[12.5px]', active ? 'font-semibold text-main' : 'text-muted')}>
                  {option.name}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
