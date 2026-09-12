import { useState } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';

// ============================================================
// NavMenu - cùng một danh sách item, hai hình thái, cùng easing:
//  - mode "dock":    hàng icon tròn nổi dưới đáy, phóng to theo khoảng cách con trỏ
//  - mode "sidebar": menu dashboard truyền thống bên trái (icon + tiêu đề)
// Nút < trong dock mở sidebar, nút > trong sidebar thu về dock.
//
// Bề rộng sidebar (236px + 2 * 20px lề) khớp với padding-left của AppShell,
// đổi một bên thì phải đổi hằng NAV_SIDEBAR_WIDTH bên kia.
// ============================================================
export const NAV_SIDEBAR_WIDTH = 272;

export type NavMenuMode = 'dock' | 'sidebar';

export interface NavMenuItem {
  id: string;
  label: string;
  icon: IconName;
}

interface NavMenuProps {
  items: NavMenuItem[];
  /** id của item đang mở */
  active: string;
  mode: NavMenuMode;
  onModeChange: (mode: NavMenuMode) => void;
  onSelect: (id: string) => void;
}

/** Lớp kính dùng chung cho cả dock và sidebar */
const GLASS =
  'border border-surface/90 bg-surface/80 backdrop-blur-xl backdrop-saturate-150 shadow-glass';

export function NavMenu({ items, active, mode, onModeChange, onSelect }: NavMenuProps) {
  const [hover, setHover] = useState(-1);

  // Dock phóng to theo khoảng cách tới con trỏ (kiểu dock macOS)
  const distance = (i: number) => (hover < 0 ? 9 : Math.abs(i - hover));
  const scaleFor = (i: number) => {
    const d = distance(i);
    return d === 0 ? 1.28 : d === 1 ? 1.12 : d === 2 ? 1.04 : 1;
  };
  const liftFor = (i: number) => {
    const d = distance(i);
    return d === 0 ? -10 : d === 1 ? -4 : 0;
  };

  /* ---------- sidebar ---------- */
  if (mode === 'sidebar') {
    return (
      <aside
        onMouseLeave={() => setHover(-1)}
        className={clsx(
          'fixed inset-y-5 left-5 z-35 flex w-[236px] flex-col gap-1.5 rounded-3xl p-3.5',
          'animate-sidebar-in',
          GLASS
        )}
      >
        <header className="flex items-center gap-2.5 px-1.5 pt-1.5 pb-3.5">
          <div className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[10px] bg-ink text-on-ink">
            <img src="/icon.svg" alt="UniPark Logo" className="h-6 w-6 object-contain" />
          </div>
          <span className="flex-1 text-xs font-bold tracking-[.08em] text-muted uppercase">Menu</span>
          <button
            type="button"
            title="Thu về dock"
            aria-label="Thu về dock"
            onClick={() => onModeChange('dock')}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-subtle bg-surface text-muted
                       shadow-dock transition-all duration-300 ease-expo hover:scale-110 hover:bg-ink hover:text-on-ink"
          >
            <Icon name="chevronRight" size={16} strokeWidth={2.1} />
          </button>
        </header>

        {items.map((item, i) => {
          const hovered = hover === i;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setHover(i)}
              onClick={() => onSelect(item.id)}
              style={{ animationDelay: `${i * 34}ms` }}
              className={clsx(
                'relative flex h-[46px] items-center gap-3 rounded-2xl border px-2.5 text-left',
                'animate-row-in transition-[transform,background-color,color,border-color] duration-300 ease-expo',
                isActive
                  ? 'border-transparent bg-ink text-on-ink'
                  : hovered
                    ? 'translate-x-[3px] border-subtle bg-surface text-main'
                    : 'border-transparent bg-transparent text-muted'
              )}
            >
              <span
                className={clsx(
                  'grid h-7 w-7 shrink-0 place-items-center rounded-[9px]',
                  'transition-[background-color,transform] duration-300 ease-expo',
                  isActive ? 'bg-ink-soft' : hovered ? 'scale-105 bg-accent' : 'bg-transparent'
                )}
              >
                <Icon name={item.icon} size={18} />
              </span>
              <span className="flex-1 text-sm font-semibold tracking-[-.01em] whitespace-nowrap">
                {item.label}
              </span>
              {isActive && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ink-accent" />}
            </button>
          );
        })}
      </aside>
    );
  }

  /* ---------- dock ---------- */
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[26px] z-30 flex animate-dock-in justify-center">
      <div
        onMouseLeave={() => setHover(-1)}
        className={clsx('pointer-events-auto flex items-end gap-2.5 rounded-full px-4 py-3', GLASS)}
      >
        <button
          type="button"
          title="Mở menu bên trái"
          aria-label="Mở menu bên trái"
          onClick={() => onModeChange('sidebar')}
          className="grid h-[50px] w-[50px] shrink-0 origin-bottom place-items-center rounded-full border border-subtle
                     bg-ink text-on-ink shadow-dock-ink transition-[transform,background-color] duration-300 ease-expo
                     hover:-translate-y-2.5 hover:scale-[1.18] hover:bg-ink-soft"
        >
          <Icon name="chevronLeft" size={20} strokeWidth={2.1} />
        </button>
        <div className="mx-0.5 mb-2.5 h-[30px] w-px bg-subtle" />

        {items.map((item, i) => {
          const hovered = hover === i;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              onMouseEnter={() => setHover(i)}
              onClick={() => onSelect(item.id)}
              style={{ transform: `translateY(${liftFor(i)}px) scale(${scaleFor(i)})` }}
              className={clsx(
                'relative grid h-[50px] w-[50px] shrink-0 origin-bottom place-items-center rounded-full border border-subtle',
                'shadow-dock transition-[transform,background-color,color] duration-300 ease-expo',
                hovered
                  ? 'bg-ink text-on-ink'
                  : isActive
                    ? 'bg-accent text-main'
                    : 'bg-surface text-muted'
              )}
            >
              <Icon name={item.icon} size={21} />
              {isActive && !hovered && (
                <span className="absolute bottom-[5px] h-1 w-1 rounded-full bg-brand" />
              )}
              <span
                className={clsx(
                  'pointer-events-none absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 whitespace-nowrap',
                  'rounded-md bg-ink px-2.5 py-[5px] text-xs font-semibold text-on-ink transition-all duration-200',
                  hovered ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0'
                )}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
