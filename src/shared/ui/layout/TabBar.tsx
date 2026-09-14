import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';
import { TabContextMenu } from './TabContextMenu';
import type { TabMenuItem } from './TabContextMenu';

export interface TabBarItem {
  id: string;
  label: string;
  icon: IconName;
  badge?: boolean;
  pinned?: boolean;
}

interface TabBarProps {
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
const BAR_BORDER = 2;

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
  const tabRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [row, setRow] = useState({ w: 0, h: 0 });
  const [bounds, setBounds] = useState(0);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [indicator, setIndicator] = useState({ x: 0, w: 0 });

  const [dragIndex, setDragIndex] = useState(-1);
  const [dropTarget, setDropTarget] = useState<{ index: number; side: 'left' | 'right' } | null>(null);

  const safeItems = items || [];
  const expanded = safeItems.length > 0;

  const measureIndicator = useCallback(() => {
    const el = tabRefs.current[value];
    if (!el) return;
    setIndicator({ x: el.offsetLeft, w: el.offsetWidth });
  }, [value]);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, safeItems]);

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
    tabRefs.current[value]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'nearest',
    });
  }, [value, safeItems.length]);

  const closeMenu = useCallback(() => setMenu(null), []);

  const barWidth = expanded
    ? Math.min(row.w + BAR_BORDER, bounds || row.w + BAR_BORDER)
    : DOT_SIZE;
  const barHeight = expanded ? row.h + BAR_BORDER : DOT_SIZE;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (safeItems.length < 2) return;
    const i = safeItems.findIndex((t) => t.id === value);
    if (i < 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSelect(safeItems[(i + 1) % safeItems.length].id);
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSelect(safeItems[(i - 1 + safeItems.length) % safeItems.length].id);
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
    const el = e.currentTarget as HTMLElement;
    el.style.opacity = '0.5';
  };

  const handleDragEnd = (e: React.DragEvent) => {
    (e.currentTarget as HTMLElement).style.opacity = '';
    setDragIndex(-1);
    setDropTarget(null);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragIndex < 0 || index === dragIndex) {
      setDropTarget(null);
      return;
    }
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const midX = rect.left + rect.width / 2;
    const side = e.clientX < midX ? 'left' : 'right';
    setDropTarget({ index, side });
  };

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex < 0 || !onReorder) return;

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const midX = rect.left + rect.width / 2;
    let toIndex = e.clientX < midX ? index : index + 1;
    if (dragIndex < toIndex) toIndex -= 1;

    if (dragIndex !== toIndex) {
      onReorder(dragIndex, toIndex);
    }

    setDragIndex(-1);
    setDropTarget(null);
  };

  const menuItems = useMemo<TabMenuItem[]>(() => {
    if (!menu) return [];
    const at = safeItems.findIndex((t) => t.id === menu.id);
    const target = safeItems[at];
    if (!target) return [];

    return [
      {
        key: 'pin',
        label: target.pinned ? 'Bỏ ghim tab' : 'Ghim tab',
        icon: 'pinned',
        onSelect: () => onTogglePin(target.id),
      },
      {
        key: 'close',
        label: 'Đóng tab',
        icon: 'close',
        separated: true,
        onSelect: () => onClose(target.id),
      },
      {
        key: 'others',
        label: 'Đóng các tab khác',
        icon: 'closeOthers',
        disabled: !safeItems.some((t) => t.id !== target.id && !t.pinned),
        onSelect: () => onCloseOthers(target.id),
      },
      {
        key: 'right',
        label: 'Đóng các tab bên phải',
        icon: 'chevronRight',
        disabled: !safeItems.slice(at + 1).some((t) => !t.pinned),
        onSelect: () => onCloseRight(target.id),
      },
      {
        key: 'all',
        label: 'Đóng tất cả tab',
        icon: 'close',
        danger: true,
        separated: true,
        onSelect: onCloseAll,
      },
    ];
  }, [menu, safeItems, onClose, onCloseAll, onCloseOthers, onCloseRight, onTogglePin]);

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
          className={clsx(
            'absolute inset-0 z-20 rounded-full outline-none',
            expanded && 'pointer-events-none',
          )}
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
              'relative flex w-max shrink-0 items-center gap-0.5 p-2',
              'transition-[opacity,transform] duration-300 ease-expo',
              expanded ? 'scale-100 opacity-100 delay-150' : 'scale-90 opacity-0',
            )}
          >
            {expanded && indicator.w > 0 && (
              <span
                aria-hidden
                className="absolute top-2 bottom-2 z-0 rounded-full bg-ink transition-[transform,width] duration-500 ease-expo"
                style={{
                  width: indicator.w,
                  transform: `translateX(${indicator.x}px)`,
                }}
              />
            )}

            {safeItems.map((item, index) => {
              const active = item.id === value;
              const isDragOver = dropTarget?.index === index;
              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    tabRefs.current[item.id] = el;
                  }}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragEnd={handleDragEnd}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragLeave={() => setDropTarget(null)}
                  className={clsx(
                    'group relative z-10 shrink-0 animate-pill-in',
                    isDragOver && 'tab-drag-over',
                    isDragOver && dropTarget?.side === 'right' && 'tab-drag-over-right',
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
                    title={item.label}
                    onClick={() => onSelect(item.id)}
                    onAuxClick={(e) => {
                      if (e.button !== 1) return;
                      e.preventDefault();
                      onClose(item.id);
                    }}
                    className={clsx(
                      'flex h-12 max-w-[230px] items-center gap-[9px] rounded-full pl-[14px]',
                      'font-semibold tracking-[-.01em] outline-none',
                      'transition-[color] duration-300 ease-expo',
                      'focus-visible:ring-2 focus-visible:ring-brand/60',
                      item.pinned ? 'pr-[31px]' : 'pr-[35px]',
                      active ? 'text-on-ink' : 'text-muted hover:bg-accent hover:text-main',
                    )}
                  >
                    <span className="relative shrink-0">
                      <Icon
                        name={item.icon}
                        size={21}
                        className={clsx(
                          'transition-transform duration-300 ease-expo',
                          active ? 'scale-100' : 'group-hover:scale-105',
                        )}
                      />
                      {item.badge && (
                        <span
                          className={clsx(
                            'absolute -top-px -right-px h-[7px] w-[7px] rounded-full bg-brand',
                            'ring-[2.5px] transition-colors duration-300 ease-expo',
                            active ? 'ring-ink' : 'ring-surface group-hover:ring-accent',
                          )}
                        />
                      )}
                    </span>
                    <span className="min-w-0 truncate text-[14.5px]">{item.label}</span>
                  </button>

                  {item.pinned ? (
                    <span
                      aria-hidden
                      title="Tab đã ghim"
                      className={clsx(
                        'pointer-events-none absolute top-1/2 right-[11px] -translate-y-1/2',
                        'transition-colors duration-300 ease-expo',
                        active ? 'text-on-ink/70' : 'text-muted/70',
                      )}
                    >
                      <Icon name="pinned" size={13} strokeWidth={2} />
                    </span>
                  ) : (
                    <button
                      type="button"
                      title="Đóng tab"
                      aria-label={`Đóng tab ${item.label}`}
                      onClick={() => onClose(item.id)}
                      className={clsx(
                        'absolute top-1/2 right-[9px] z-10 grid h-[22px] w-[22px] -translate-y-1/2',
                        'place-items-center rounded-full outline-none',
                        'transition-[background-color,color] duration-200 ease-expo',
                        'focus-visible:ring-2 focus-visible:ring-brand/60',
                        active
                          ? 'text-on-ink/60 hover:bg-ink-soft hover:text-on-ink'
                          : 'text-muted/55 hover:bg-strong hover:text-main',
                      )}
                    >
                      <Icon name="close" size={12} strokeWidth={2.4} />
                    </button>
                  )}
                </div>
              );
            })}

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
    </div>
  );
}
