import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';

// ============================================================
// PillNav - thanh nav pill, tab đang chọn giãn thành pill "ink" kèm nhãn
//
// Indicator đo bằng ref chứ không bằng CSS: nhãn chỉ fade chứ không transition
// width, nên useLayoutEffect đọc được offsetWidth cuối cùng ngay lập tức -> pill
// trượt và giãn mượt, không giật. Đo lại sau document.fonts.ready vì font swap
// làm đổi bề rộng nhãn.
// ============================================================
export interface PillNavItem {
  id: string;
  label: string;
  icon: IconName;
  /** Chấm nhỏ báo có nội dung mới */
  badge?: boolean;
}

interface PillNavProps {
  items: PillNavItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}

export function PillNav({ items, value, onChange, className }: PillNavProps) {
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState({ x: 0, w: 0 });

  const measure = useCallback(() => {
    const el = itemRefs.current[value];
    if (!el) return;
    setIndicator({ x: el.offsetLeft - 8, w: el.offsetWidth });
  }, [value]);

  useLayoutEffect(() => {
    measure();
  }, [measure, items]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    // Font swap làm đổi bề rộng nhãn -> đo lại khi font đã sẵn sàng
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, items]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const i = items.findIndex((n) => n.id === value);
    if (i < 0) return;
    if (e.key === 'ArrowRight') onChange(items[(i + 1) % items.length].id);
    if (e.key === 'ArrowLeft') onChange(items[(i - 1 + items.length) % items.length].id);
  };

  return (
    <nav
      onKeyDown={handleKeyDown}
      role="tablist"
      aria-label="Điều hướng chính"
      className={clsx(
        'relative flex items-center gap-0.5 rounded-full border border-subtle bg-surface p-2 shadow-pill',
        className
      )}
    >
      {/* Indicator trượt phía sau - chỉ là lớp polish, nút active tự vẽ nền ink */}
      <span
        aria-hidden
        className="absolute top-2 bottom-2 left-2 z-0 rounded-full bg-ink transition-[transform,width] duration-500 ease-expo"
        style={{ width: indicator.w, transform: `translateX(${indicator.x}px)` }}
      />

      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              itemRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            title={item.label}
            onClick={() => onChange(item.id)}
            className={clsx(
              'group relative z-10 flex h-12 items-center gap-[9px] rounded-full font-semibold tracking-[-.01em]',
              'outline-none transition-[padding,color,background-color] duration-400 ease-expo',
              'focus-visible:ring-2 focus-visible:ring-brand/60',
              active
                ? 'bg-ink px-[18px] text-on-ink delay-150'
                : 'px-[13px] text-muted hover:bg-accent hover:text-main'
            )}
          >
            <Icon
              name={item.icon}
              size={21}
              className={clsx(
                'shrink-0 transition-transform duration-450 ease-expo',
                active ? 'scale-100' : 'scale-95 group-hover:scale-105'
              )}
            />
            {active && (
              <span className="animate-pill-in pr-1 text-[14.5px] whitespace-nowrap [animation-delay:80ms]">
                {item.label}
              </span>
            )}
            {item.badge && !active && (
              <span className="absolute top-[9px] right-[9px] h-[7px] w-[7px] rounded-full bg-brand ring-[2.5px] ring-surface" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
