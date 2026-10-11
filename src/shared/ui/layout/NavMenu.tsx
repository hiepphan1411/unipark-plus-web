import { Fragment, useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { LogoWordmark } from '../Logo';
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
// NavMenu - sidebar kính kiểu iPad (trái/phải) chia nhóm theo đối tượng nghiệp vụ, mỗi nhóm thu/mở
// được; hoặc dock nổi phẳng phóng to theo con trỏ, giữa các nhóm có vạch ngăn mảnh.
// Mục đang chọn: nền màu nhấn đặc, chữ trắng - như sidebar Cài đặt của iPad.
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
    return d === 0 ? 1.24 : d === 1 ? 1.1 : d === 2 ? 1.03 : 1;
  };
  const liftFor = (i: number) => {
    const d = distance(i);
    return d === 0 ? -9 : d === 1 ? -4 : 0;
  };

  if (mode === 'sidebar') {
    return (
      <aside
        className={clsx(
          'glass fixed inset-y-5 z-35 flex w-[280px] flex-col rounded-[28px] px-3 pt-4 pb-3',
          side === 'left' ? 'left-5' : 'right-5',
          'animate-sidebar-in',
        )}
      >
        <header className="flex items-center gap-2 px-2 pb-4">
          <LogoWordmark size={34} className="min-w-0 flex-1" />
          <button
            type="button"
            title="Thu về dock"
            aria-label="Thu về dock"
            onClick={() => onModeChange('dock')}
            className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-accent text-muted
                       transition-[background-color,color,transform] duration-200 ease-expo hover:text-main active:scale-90"
          >
            <Icon name={side === 'left' ? 'chevronLeft' : 'chevronRight'} size={16} strokeWidth={2.3} />
          </button>
        </header>

        <nav className="-mr-1.5 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1.5 pb-1">
          {sections.map(({ group, items: sectionItems }) => {
            const hasActive = sectionItems.some((item) => item.id === active);
            // Nhóm chứa màn đang mở luôn mở ra để người dùng biết mình đang ở đâu
            const collapsed = !!group && collapsedGroups.includes(group.id) && !hasActive;

            const renderItem = (item: NavMenuItem) => {
              const i = ordered.indexOf(item);
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  tabIndex={collapsed ? -1 : 0}
                  onClick={() => onSelect(item.id)}
                  style={{ animationDelay: `${i * 28}ms` }}
                  aria-current={isActive ? 'page' : undefined}
                  className={clsx(
                    // min-h thay cho h cố định để nhãn dài xuống dòng thay vì bị cắt "..."
                    'flex min-h-10 w-full shrink-0 animate-row-in items-center gap-3 rounded-[12px] px-2.5 py-2 text-left',
                    'transition-[background-color,color] duration-200 ease-expo',
                    isActive ? 'bg-brand text-on-brand' : 'text-main hover:bg-main/[0.055] active:bg-main/[0.09]',
                  )}
                >
                  <Icon
                    name={item.icon}
                    size={20}
                    strokeWidth={isActive ? 2 : 1.8}
                    className={clsx('shrink-0', !isActive && 'text-brand')}
                  />
                  <span
                    className={clsx(
                      'min-w-0 flex-1 text-[15px] leading-snug tracking-[-.015em] text-pretty break-words',
                      isActive ? 'font-semibold' : 'font-medium',
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              );
            };

            if (!group) {
              return <div key="root" className="flex flex-col gap-0.5">{sectionItems.map(renderItem)}</div>;
            }

            return (
              <div key={group.id} className="flex flex-col">
                {/* Tiêu đề nhóm kiểu sidebar iPad: chữ đậm màu phụ, mũi tên thu/mở bên phải */}
                <button
                  type="button"
                  onClick={() => onToggleGroup(group.id)}
                  aria-expanded={!collapsed}
                  className="group/head flex h-8 shrink-0 items-center gap-2 rounded-[10px] px-2.5 text-left
                             transition-colors duration-200 hover:bg-main/[0.04]"
                >
                  <span className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-[-.005em] text-muted group-hover/head:text-main">
                    {group.label}
                  </span>
                  <Icon
                    name="chevronDown"
                    size={14}
                    strokeWidth={2.4}
                    className={clsx(
                      'shrink-0 text-brand transition-transform duration-300 ease-expo',
                      collapsed && '-rotate-90',
                    )}
                  />
                </button>

                <div
                  className={clsx(
                    'grid transition-[grid-template-rows,opacity] duration-300 ease-expo',
                    collapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100',
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="flex flex-col gap-0.5 pt-0.5">{sectionItems.map(renderItem)}</div>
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
        className="glass pointer-events-auto flex max-w-full items-end gap-2 rounded-[30px] px-3 py-2.5"
      >
        <button
          type="button"
          title={`Mở menu bên ${side === 'left' ? 'trái' : 'phải'}`}
          aria-label="Mở menu dạng sidebar"
          onClick={() => onModeChange('sidebar')}
          className="grid h-12 w-12 shrink-0 origin-bottom place-items-center rounded-full bg-main/[0.06] text-main
                     transition-[transform,background-color] duration-[400ms] ease-expo
                     hover:-translate-y-2 hover:scale-[1.15] hover:bg-main/10"
        >
          <Icon name={side === 'left' ? 'chevronLeft' : 'chevronRight'} size={20} strokeWidth={2.2} />
        </button>
        <div className="mx-0.5 mb-3.5 h-5 w-px shrink-0 bg-main/12" />

        {sections.map(({ group, items: sectionItems }, sectionIndex) => (
          <Fragment key={group?.id ?? 'root'}>
            {sectionIndex > 0 && <div className="mx-0.5 mb-3.5 h-5 w-px shrink-0 bg-main/12" />}
            {sectionItems.map((item) => {
              const i = ordered.indexOf(item);
              const hovered = hover === i;
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  onMouseEnter={() => setHover(i)}
                  onClick={() => onSelect(item.id)}
                  style={{ transform: `translateY(${liftFor(i)}px) scale(${scaleFor(i)})` }}
                  className={clsx(
                    'relative grid h-12 w-12 shrink-0 origin-bottom place-items-center rounded-full',
                    'transition-[transform,background-color,color] duration-[400ms] ease-expo',
                    isActive
                      ? 'bg-brand text-on-brand'
                      : hovered
                        ? 'bg-main/10 text-brand'
                        : 'bg-main/[0.05] text-brand',
                  )}
                >
                  <Icon name={item.icon} size={21} strokeWidth={isActive ? 2 : 1.8} />
                  <span
                    className={clsx(
                      'pointer-events-none absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 whitespace-nowrap',
                      'rounded-full bg-ink px-3 py-[5px] text-[12.5px] font-semibold text-on-ink',
                      'transition-[transform,opacity] duration-200 ease-expo',
                      hovered ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0',
                    )}
                  >
                    {item.label}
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
