import { Fragment, useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';
import type { NavGroup } from './shell.types';

// = bề rộng sidebar (280) + lề trái/phải 20px + khoảng thở 16px với nội dung
export const NAV_SIDEBAR_WIDTH = 316;

export type NavMenuMode = 'dock' | 'sidebar';
export type NavSide = 'left' | 'right';

export interface NavMenuItem {
  id: string;
  label: string;
  icon: IconName;
  group?: string;
}

interface NavMenuProps {
  items: NavMenuItem[];
  groups: NavGroup[];
  active: string;
  mode: NavMenuMode;
  side: NavSide;
  collapsedGroups: string[];
  onToggleGroup: (groupId: string) => void;
  onModeChange: (mode: NavMenuMode) => void;
  onSelect: (id: string) => void;
}

const GLASS =
  'border border-surface/90 bg-surface/80 backdrop-blur-xl backdrop-saturate-150 shadow-glass';

interface Section {
  group: NavGroup | null;
  items: NavMenuItem[];
}

// Gom item theo thứ tự nhóm khai báo; item không thuộc nhóm nào đứng đầu
function buildSections(items: NavMenuItem[], groups: NavGroup[]): Section[] {
  const loose = items.filter((item) => !item.group || !groups.some((g) => g.id === item.group));
  const sections: Section[] = loose.length ? [{ group: null, items: loose }] : [];
  for (const group of groups) {
    const inGroup = items.filter((item) => item.group === group.id);
    if (inGroup.length) sections.push({ group, items: inGroup });
  }
  return sections;
}

// ============================================================
// NavMenu - sidebar kính (trái/phải) dạng cây thư mục theo đối tượng nghiệp vụ, hoặc dock nổi
// phẳng phóng to theo con trỏ; giữa các nhóm trên dock có vạch ngăn mảnh
// ============================================================
export function NavMenu({
  items,
  groups,
  active,
  mode,
  side,
  collapsedGroups,
  onToggleGroup,
  onModeChange,
  onSelect,
}: NavMenuProps) {
  const [hover, setHover] = useState(-1);
  const sections = useMemo(() => buildSections(items, groups), [items, groups]);
  // Thứ tự phẳng theo nhóm - dùng chung cho hiệu ứng phóng to và độ trễ xuất hiện
  const ordered = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  useEffect(() => {
    setHover(-1);
  }, [mode]);

  const distance = (i: number) => (hover < 0 ? 9 : Math.abs(i - hover));
  const scaleFor = (i: number) => {
    const d = distance(i);
    return d === 0 ? 1.28 : d === 1 ? 1.12 : d === 2 ? 1.04 : 1;
  };
  const liftFor = (i: number) => {
    const d = distance(i);
    return d === 0 ? -10 : d === 1 ? -4 : 0;
  };

  if (mode === 'sidebar') {
    return (
      <aside
        onMouseLeave={() => setHover(-1)}
        className={clsx(
          'fixed inset-y-5 z-35 flex w-[280px] flex-col gap-1.5 rounded-3xl p-3.5',
          side === 'left' ? 'left-5' : 'right-5',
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
                       shadow-dock transition-[transform,background-color,color,border-color] duration-300 ease-expo hover:scale-110 hover:bg-ink hover:text-on-ink"
          >
            <Icon name={side === 'left' ? 'chevronRight' : 'chevronLeft'} size={16} strokeWidth={2.1} />
          </button>
        </header>

        <nav className="-mr-2 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-2">
          {sections.map(({ group, items: sectionItems }) => {
            const hasActive = sectionItems.some((item) => item.id === active);
            // Nhóm chứa màn đang mở luôn mở ra để người dùng biết mình đang ở đâu
            const collapsed = !!group && collapsedGroups.includes(group.id) && !hasActive;

            const renderItem = (item: NavMenuItem, nested: boolean) => {
              const i = ordered.indexOf(item);
              const hovered = hover === i;
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  tabIndex={collapsed ? -1 : 0}
                  onMouseEnter={() => setHover(i)}
                  onClick={() => onSelect(item.id)}
                  style={{ animationDelay: `${i * 34}ms` }}
                  className={clsx(
                    // min-h thay cho h cố định để nhãn dài xuống dòng thay vì bị cắt "..."
                    'relative flex shrink-0 items-center gap-3 rounded-2xl border px-2.5 py-1.5 text-left',
                    nested ? 'min-h-[42px]' : 'min-h-[46px]',
                    'animate-row-in transition-[transform,background-color,color,border-color] duration-300 ease-expo',
                    isActive
                      ? 'border-transparent bg-ink text-on-ink'
                      : hovered
                        ? 'translate-x-[3px] border-subtle bg-surface text-main'
                        : 'border-transparent bg-transparent text-muted'
                  )}
                >
                  {/* Nhánh ngang nối item với đường dọc của thư mục */}
                  {nested && <span aria-hidden className="absolute top-1/2 -left-[11px] h-px w-2.5 bg-strong/70" />}
                  <span
                    className={clsx(
                      'grid h-7 w-7 shrink-0 place-items-center rounded-[9px]',
                      'transition-[background-color,transform] duration-300 ease-expo',
                      isActive ? 'bg-ink-soft' : hovered ? 'scale-105 bg-accent' : 'bg-transparent'
                    )}
                  >
                    <Icon name={item.icon} size={nested ? 17 : 18} />
                  </span>
                  <span className="min-w-0 flex-1 text-sm leading-snug font-semibold tracking-[-.01em] text-pretty break-words">
                    {item.label}
                  </span>
                  {isActive && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ink-accent" />}
                </button>
              );
            };

            if (!group) {
              return <Fragment key="root">{sectionItems.map((item) => renderItem(item, false))}</Fragment>;
            }

            return (
              <div key={group.id} className="flex flex-col">
                {/* Nút thư mục - bấm để thu/mở nhánh */}
                <button
                  type="button"
                  onClick={() => onToggleGroup(group.id)}
                  aria-expanded={!collapsed}
                  className={clsx(
                    'flex min-h-[42px] shrink-0 items-center gap-3 rounded-2xl border border-transparent px-2.5 py-1.5 text-left',
                    'transition-[transform,background-color,color] duration-300 ease-expo hover:translate-x-[3px] hover:bg-surface/70',
                    hasActive ? 'text-main' : 'text-muted hover:text-main'
                  )}
                >
                  <span
                    className={clsx(
                      'grid h-7 w-7 shrink-0 place-items-center rounded-[9px] bg-accent',
                      hasActive && 'text-brand'
                    )}
                  >
                    <Icon name={group.icon} size={16} strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1 text-[13px] leading-snug font-bold tracking-[-.005em] text-pretty break-words">
                    {group.label}
                  </span>
                  <span className="text-[11px] font-semibold tabular-nums opacity-60">{sectionItems.length}</span>
                  <Icon
                    name="chevronDown"
                    size={14}
                    strokeWidth={2.2}
                    className={clsx('shrink-0 transition-transform duration-300 ease-expo', collapsed && '-rotate-90')}
                  />
                </button>

                <div
                  className={clsx(
                    'grid transition-[grid-template-rows,opacity] duration-300 ease-expo',
                    collapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    {/* Đường dọc của thư mục, căn giữa icon nút thư mục */}
                    <div className="mt-0.5 mb-1 ml-[23px] flex flex-col gap-0.5 border-l border-strong/70 pl-2.5">
                      {sectionItems.map((item) => renderItem(item, true))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
      </aside>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[26px] z-30 flex animate-dock-in justify-center px-4">
      <div
        onMouseLeave={() => setHover(-1)}
        className={clsx('pointer-events-auto flex max-w-full items-end gap-2.5 rounded-full px-4 py-3', GLASS)}
      >
        <button
          type="button"
          title={`Mở menu bên ${side === 'left' ? 'trái' : 'phải'}`}
          aria-label="Mở menu dạng sidebar"
          onClick={() => onModeChange('sidebar')}
          className="grid h-[50px] w-[50px] shrink-0 origin-bottom place-items-center rounded-full border border-subtle
                     bg-ink text-on-ink shadow-dock-ink
                     transition-[transform,background-color,box-shadow] duration-[400ms] ease-expo
                     hover:-translate-y-2.5 hover:scale-[1.18] hover:bg-ink-soft"
        >
          <Icon name={side === 'left' ? 'chevronLeft' : 'chevronRight'} size={20} strokeWidth={2.1} />
        </button>
        <div className="mx-0.5 mb-2.5 h-[30px] w-px shrink-0 bg-subtle" />

        {sections.map(({ group, items: sectionItems }, sectionIndex) => (
          <Fragment key={group?.id ?? 'root'}>
            {sectionIndex > 0 && <div className="mb-3.5 h-[22px] w-px shrink-0 bg-subtle" />}
            {sectionItems.map((item) => {
              const i = ordered.indexOf(item);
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
                    'shadow-dock transition-[transform,background-color,color] duration-[400ms] ease-expo',
                    hovered ? 'bg-ink text-on-ink' : isActive ? 'bg-accent text-main' : 'bg-surface text-muted'
                  )}
                >
                  <Icon name={item.icon} size={21} />
                  {isActive && !hovered && <span className="absolute bottom-[5px] h-1 w-1 rounded-full bg-brand" />}
                  <span
                    className={clsx(
                      'pointer-events-none absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 whitespace-nowrap',
                      'rounded-md bg-ink px-2.5 py-[5px] text-xs font-semibold text-on-ink',
                      'transition-[transform,opacity] duration-200 ease-expo',
                      hovered ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0'
                    )}
                  >
                    {group ? `${group.label} · ${item.label}` : item.label}
                  </span>
                </button>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
