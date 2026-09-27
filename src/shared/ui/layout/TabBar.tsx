import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';
import { TabContextMenu } from './TabContextMenu';
import type { TabMenuItem } from './TabContextMenu';
import { buildTabMenu } from './tab-menu';
import { useTabDrag } from './use-tab-drag';

export interface TabBarItem {
  id: string;
  label: string;
  icon: IconName;
  badge?: boolean;
  pinned?: boolean;
}

export interface TabBarProps {
  items: TabBarItem[];
  value: string;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onCloseOthers: (id: string) => void;
  onCloseRight: (id: string) => void;
  onCloseAll: () => void;
  onTogglePin: (id: string) => void;
  onRestore: () => void;
  onNewTab: () => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
}

const DOT_SIZE = 14;
const TAB_WIDTH = 'w-[168px]';
const TAB_PINNED_WIDTH = 'w-11';
const BAR_BORDER = 2;
/** Số tab tối đa hiện trên thanh - phần dư gom vào dropdown ⌄ */
const MAX_VISIBLE_TABS = 10;

// Kích thước (px) khớp các class ở dưới - để tính trước bao nhiêu tab vừa thanh mà không phải
// render thử: TAB_WIDTH / TAB_PINNED_WIDTH, gap-1 giữa các ô, p-1.5 của hàng, vạch ngăn + nút "+"
// ở cuối, và nút "+N ⌄" khi có tab dư.
const TAB_PX = 168;
const TAB_PINNED_PX = 44;
const GAP_PX = 4;
const ROW_PADDING_PX = 12;
const TRAILING_PX = GAP_PX + 9 + GAP_PX + 36;
const OVERFLOW_BUTTON_PX = GAP_PX + 64;

/** Số tab đầu danh sách vừa khít `budget` px (không tính quá MAX_VISIBLE_TABS). */
function countFitting(items: TabBarItem[], budget: number, reserveOverflow: boolean): number {
  let used = ROW_PADDING_PX + TRAILING_PX + (reserveOverflow ? OVERFLOW_BUTTON_PX : 0);
  let count = 0;
  for (const item of items.slice(0, MAX_VISIBLE_TABS)) {
    const width = (item.pinned ? TAB_PINNED_PX : TAB_PX) + (count > 0 ? GAP_PX : 0);
    if (used + width > budget) break;
    used += width;
    count++;
  }
  return count;
}

// Thanh không bao giờ cuộn: hiện tối đa MAX_VISIBLE_TABS tab và không quá số tab vừa bề ngang
// (`budget`, 0 = chưa đo được), phần còn lại gom vào dropdown ⌄. Tab đang mở luôn phải nằm trên
// thanh: nếu nó thuộc phần dư thì đổi chỗ với ô cuối.
function splitVisible(items: TabBarItem[], activeId: string, budget: number) {
  const fitsAll =
    items.length <= MAX_VISIBLE_TABS && (budget <= 0 || countFitting(items, budget, false) >= items.length);
  if (fitsAll) return { visible: items, overflow: [] as TabBarItem[] };

  const capacity = Math.max(1, budget > 0 ? countFitting(items, budget, true) : MAX_VISIBLE_TABS);
  const visible = items.slice(0, capacity);
  const activeIndex = items.findIndex((t) => t.id === activeId);
  if (activeIndex >= capacity) visible[capacity - 1] = items[activeIndex];
  const shown = new Set(visible.map((t) => t.id));
  return { visible, overflow: items.filter((t) => !shown.has(t.id)) };
}

export function TabBar({
  items,
  value,
  onSelect,
  onClose,
  onCloseOthers,
  onCloseRight,
  onCloseAll,
  onTogglePin,
  onRestore,
  onNewTab,
  onReorder,
}: TabBarProps) {
  const boundsRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const overflowRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [row, setRow] = useState({ w: 0, h: 0 });
  const [bounds, setBounds] = useState(0);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [overflowMenu, setOverflowMenu] = useState<{ x: number; y: number } | null>(null);
  const [indicator, setIndicator] = useState({ x: 0, w: 0 });

  const expanded = items.length > 0;
  const { visible, overflow } = useMemo(
    () => splitVisible(items, value, bounds - BAR_BORDER),
    [items, value, bounds],
  );

  const { draggingId, dropTarget, dragProps } = useTabDrag({
    allIds: items.map((t) => t.id),
    visibleIds: visible.map((t) => t.id),
    getElement: (id) => tabRefs.current[id] ?? null,
    axis: 'x',
    onReorder,
  });

  const measureIndicator = useCallback(() => {
    const el = tabRefs.current[value];
    if (!el) return;
    setIndicator({ x: el.offsetLeft, w: el.offsetWidth });
  }, [value]);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, visible]);

  useLayoutEffect(() => {
    const rowEl = rowRef.current;
    const boundsEl = boundsRef.current;
    if (!rowEl || !boundsEl) return;

    const sync = () => {
      setRow({ w: rowEl.offsetWidth, h: rowEl.offsetHeight });
      setBounds(boundsEl.clientWidth);
      measureIndicator();
    };
    sync();

    const observer = new ResizeObserver(sync);
    observer.observe(rowEl);
    observer.observe(boundsEl);
    document.fonts?.ready.then(sync);
    return () => observer.disconnect();
  }, [measureIndicator]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    tabRefs.current[value]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }, [value, items.length]);

  const closeMenu = useCallback(() => setMenu(null), []);
  const closeOverflowMenu = useCallback(() => setOverflowMenu(null), []);

  const barWidth = expanded ? Math.min(row.w + BAR_BORDER, bounds || row.w + BAR_BORDER) : DOT_SIZE;
  const barHeight = expanded ? row.h + BAR_BORDER : DOT_SIZE;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (items.length < 2) return;
    const i = items.findIndex((t) => t.id === value);
    if (i < 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSelect(items[(i + 1) % items.length].id);
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSelect(items[(i - 1 + items.length) % items.length].id);
    }
  };

  const menuItems = useMemo<TabMenuItem[]>(
    () =>
      menu
        ? buildTabMenu(items, menu.id, { onClose, onCloseOthers, onCloseRight, onCloseAll, onTogglePin })
        : [],
    [menu, items, onClose, onCloseAll, onCloseOthers, onCloseRight, onTogglePin],
  );

  const overflowItems = useMemo<TabMenuItem[]>(
    () => overflow.map((tab) => ({ key: tab.id, label: tab.label, icon: tab.icon, onSelect: () => onSelect(tab.id) })),
    [overflow, onSelect],
  );

  const openOverflow = () => {
    const rect = overflowRef.current?.getBoundingClientRect();
    if (rect) setOverflowMenu({ x: rect.right - 220, y: rect.bottom + 8 });
  };

  return (
    <div ref={boundsRef} className="flex w-full justify-center">
      <div
        style={{ width: barWidth, height: barHeight }}
        className={clsx(
          'relative overflow-hidden rounded-full border shadow-pill',
          'transition-[width,height,background-color,border-color,transform] duration-500 ease-expo',
          expanded
            ? 'border-subtle bg-surface'
            : 'cursor-pointer border-transparent bg-ink delay-100 hover:scale-125',
        )}
      >
        <button
          type="button"
          title="Mở lại tab của màn đang xem"
          aria-label="Mở lại thanh tab"
          aria-hidden={expanded}
          onClick={onRestore}
          className={clsx('absolute inset-0 z-20 rounded-full outline-none', expanded && 'pointer-events-none')}
        />

        <div
          ref={scrollRef}
          className="absolute inset-0 flex items-center overflow-x-auto overflow-y-hidden
                     overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div
            ref={rowRef}
            role="tablist"
            aria-label="Tab đang mở"
            onKeyDown={handleKeyDown}
            className={clsx(
              'relative flex w-max shrink-0 items-center gap-1 p-1.5',
              'transition-[opacity,transform] duration-300 ease-expo',
              expanded ? 'scale-100 opacity-100 delay-150' : 'scale-90 opacity-0',
            )}
          >
            {expanded && indicator.w > 0 && (
              <span
                aria-hidden
                className="absolute top-1.5 bottom-1.5 z-0 rounded-full bg-ink transition-[transform,width] duration-500 ease-expo"
                style={{ width: indicator.w, transform: `translateX(${indicator.x}px)` }}
              />
            )}

            {visible.map((item) => {
              const active = item.id === value;
              const dropSide = dropTarget?.id === item.id ? dropTarget.side : null;
              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    tabRefs.current[item.id] = el;
                  }}
                  {...dragProps(item.id)}
                  className={clsx(
                    'group relative z-10 shrink-0 animate-pill-in',
                    // Chiều rộng cố định: mọi tab bằng nhau, tiêu đề dài chỉ cắt "…"
                    item.pinned ? TAB_PINNED_WIDTH : TAB_WIDTH,
                    draggingId === item.id && 'opacity-50',
                    dropSide && 'tab-drag-over',
                    dropSide === 'after' && 'tab-drag-over-right',
                  )}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setMenu({ id: item.id, x: e.clientX, y: e.clientY });
                  }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={item.label}
                    title={item.label}
                    onClick={() => onSelect(item.id)}
                    onAuxClick={(e) => {
                      if (e.button !== 1) return;
                      e.preventDefault();
                      onClose(item.id);
                    }}
                    className={clsx(
                      'flex h-11 w-full min-w-0 items-center rounded-full',
                      'font-semibold tracking-[-.01em] outline-none',
                      'transition-[color,background-color] duration-300 ease-expo',
                      'focus-visible:ring-2 focus-visible:ring-brand/60',
                      item.pinned ? 'justify-center' : 'gap-2.5 pr-[34px] pl-3.5',
                      active ? 'text-on-ink' : 'text-muted hover:bg-accent hover:text-main',
                    )}
                  >
                    <span className="relative shrink-0">
                      <Icon
                        name={item.icon}
                        size={19}
                        className={clsx(
                          'transition-transform duration-300 ease-expo',
                          active ? 'scale-100' : 'group-hover:scale-105',
                        )}
                      />
                      {(item.badge || item.pinned) && (
                        <span
                          className={clsx(
                            'absolute -top-px -right-px h-[7px] w-[7px] rounded-full',
                            item.badge ? 'bg-brand' : 'bg-muted',
                            'ring-[2.5px] transition-colors duration-300 ease-expo',
                            active ? 'ring-ink' : 'ring-surface group-hover:ring-accent',
                          )}
                        />
                      )}
                    </span>
                    {!item.pinned && (
                      <span className="min-w-0 flex-1 truncate text-left text-[14px]">{item.label}</span>
                    )}
                  </button>

                  {!item.pinned && (
                    <button
                      type="button"
                      title="Đóng tab"
                      aria-label={`Đóng tab ${item.label}`}
                      onClick={() => onClose(item.id)}
                      className={clsx(
                        'absolute top-1/2 right-2 z-10 grid h-[22px] w-[22px] -translate-y-1/2',
                        'place-items-center rounded-full outline-none',
                        'transition-[background-color,color,opacity] duration-200 ease-expo',
                        'focus-visible:ring-2 focus-visible:ring-brand/60',
                        active
                          ? 'text-on-ink/60 hover:bg-ink-soft hover:text-on-ink'
                          : 'text-muted/55 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-strong hover:text-main',
                      )}
                    >
                      <Icon name="close" size={12} strokeWidth={2.4} />
                    </button>
                  )}
                </div>
              );
            })}

            {overflow.length > 0 && (
              <button
                ref={overflowRef}
                type="button"
                title={`${overflow.length} tab khác`}
                aria-label={`Xem ${overflow.length} tab khác`}
                aria-haspopup="menu"
                aria-expanded={overflowMenu !== null}
                onClick={openOverflow}
                className={clsx(
                  'flex h-9 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold outline-none',
                  'transition-[background-color,color] duration-300 ease-expo',
                  'focus-visible:ring-2 focus-visible:ring-brand/60',
                  overflowMenu ? 'bg-accent text-main' : 'text-muted hover:bg-accent hover:text-main',
                )}
              >
                +{overflow.length}
                <Icon name="chevronDown" size={15} strokeWidth={2.2} />
              </button>
            )}

            <div className="mx-1 h-6 w-px shrink-0 bg-subtle" />
            <button
              type="button"
              title="Mở màn hình khác (Ctrl+K)"
              aria-label="Mở màn hình khác"
              onClick={onNewTab}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted outline-none
                         transition-[background-color,color,transform] duration-300 ease-expo
                         hover:scale-105 hover:bg-accent hover:text-main
                         focus-visible:ring-2 focus-visible:ring-brand/60"
            >
              <Icon name="plus" size={18} strokeWidth={2.1} />
            </button>
          </div>
        </div>
      </div>

      {menu && <TabContextMenu x={menu.x} y={menu.y} items={menuItems} onClose={closeMenu} />}
      {overflowMenu && (
        <TabContextMenu x={overflowMenu.x} y={overflowMenu.y} items={overflowItems} onClose={closeOverflowMenu} />
      )}
    </div>
  );
}
