import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';
import { TabContextMenu } from './TabContextMenu';
import type { TabMenuItem } from './TabContextMenu';

// ============================================================
// TabBar - thanh tab kiểu trình duyệt: mọi tab đều hiện nhãn + nút đóng,
// chuột phải mở menu (ghim / đóng tab khác / đóng bên phải / đóng tất cả).
//
// Hiệu ứng hiện - ẩn kiểu Dynamic Island: khung được đặt width/height bằng px
// (đo hàng tab qua ResizeObserver) nên còn tab thì khung giãn ra hai bên từ
// tâm, đóng hết tab thì co về đúng một chấm. `auto` không transition được nên
// bắt buộc phải đo tay; đo bằng offsetWidth vì hàng tab có transform scale.
//
// Tab đang mở tự vẽ nền ink của chính nó thay vì dùng một indicator trượt
// chung: hai lớp nền chồng nhau lệch pha chính là thứ gây "chớp" nền lúc đổi
// tab. Nay chỉ còn một lớp, màu vào - ra cùng nhịp nên không chớp nữa.
// ============================================================
export interface TabBarItem {
  id: string;
  label: string;
  icon: IconName;
  /** Chấm nhỏ báo có nội dung mới */
  badge?: boolean;
  pinned?: boolean;
}

interface TabBarProps {
  items: TabBarItem[];
  /** id tab đang xem */
  value: string;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onCloseOthers: (id: string) => void;
  onCloseRight: (id: string) => void;
  onCloseAll: () => void;
  onTogglePin: (id: string) => void;
  /** Bấm vào chấm khi đã đóng hết tab -> mở lại tab của màn đang xem */
  onRestore: () => void;
  /** Nút + cuối thanh -> mở bảng lệnh để chọn màn khác */
  onNewTab: () => void;
}

/** Đường kính chấm lúc thanh tab thu hết lại */
const DOT_SIZE = 14;
/** Bù hai viền 1px của khung: khung tính theo border-box nên phải cộng tay */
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
}: TabBarProps) {
  const boundsRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [row, setRow] = useState({ w: 0, h: 0 });
  const [bounds, setBounds] = useState(0);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);

  const expanded = items.length > 0;

  // Đo hàng tab (bề rộng tự nhiên) và bề rộng còn trống của trang
  useLayoutEffect(() => {
    const rowEl = rowRef.current;
    const boundsEl = boundsRef.current;
    if (!rowEl || !boundsEl) return;

    const sync = () => {
      setRow({ w: rowEl.offsetWidth, h: rowEl.offsetHeight });
      setBounds(boundsEl.clientWidth);
    };
    sync();

    const observer = new ResizeObserver(sync);
    observer.observe(rowEl);
    observer.observe(boundsEl);
    // Font swap làm đổi bề rộng nhãn -> đo lại khi font đã sẵn sàng
    document.fonts?.ready.then(sync);
    return () => observer.disconnect();
  }, []);

  // Lăn chuột dọc trên thanh tab -> cuộn ngang (gắn tay vì cần preventDefault)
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

  // Tab đang xem luôn nằm trong tầm nhìn khi danh sách dài hơn thanh
  useEffect(() => {
    tabRefs.current[value]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'nearest',
    });
  }, [value, items.length]);

  const closeMenu = useCallback(() => setMenu(null), []);

  const barWidth = expanded
    ? Math.min(row.w + BAR_BORDER, bounds || row.w + BAR_BORDER)
    : DOT_SIZE;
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

  const menuItems = useMemo<TabMenuItem[]>(() => {
    if (!menu) return [];
    const at = items.findIndex((t) => t.id === menu.id);
    const target = items[at];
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
        disabled: !items.some((t) => t.id !== target.id && !t.pinned),
        onSelect: () => onCloseOthers(target.id),
      },
      {
        key: 'right',
        label: 'Đóng các tab bên phải',
        icon: 'chevronRight',
        disabled: !items.slice(at + 1).some((t) => !t.pinned),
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
  }, [menu, items, onClose, onCloseAll, onCloseOthers, onCloseRight, onTogglePin]);

  return (
    <div ref={boundsRef} className="flex w-full justify-center">
      <div
        style={{ width: barWidth, height: barHeight }}
        className={clsx(
          'relative overflow-hidden rounded-full border shadow-pill',
          'transition-[width,height,background-color,border-color,transform] duration-500 ease-expo',
          expanded
            ? 'border-subtle bg-surface'
            : // Chấm thu gọn: chờ nội dung mờ hẳn rồi mới co lại
              'cursor-pointer border-transparent bg-ink delay-100 hover:scale-125',
        )}
      >
        {/* Cả chấm là một nút: bấm để bung lại thanh tab */}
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
              'flex w-max shrink-0 items-center gap-0.5 p-2',
              'transition-[opacity,transform] duration-300 ease-expo',
              expanded ? 'scale-100 opacity-100 delay-150' : 'scale-90 opacity-0',
            )}
          >
            {items.map((item) => {
              const active = item.id === value;
              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    tabRefs.current[item.id] = el;
                  }}
                  className="group relative shrink-0 animate-pill-in"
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
                    // Chuột giữa đóng tab, đúng thói quen trình duyệt
                    onAuxClick={(e) => {
                      if (e.button !== 1) return;
                      e.preventDefault();
                      onClose(item.id);
                    }}
                    className={clsx(
                      'flex h-12 max-w-[230px] items-center gap-[9px] rounded-full pl-[14px]',
                      'font-semibold tracking-[-.01em] outline-none',
                      'transition-[background-color,color] duration-300 ease-expo',
                      'focus-visible:ring-2 focus-visible:ring-brand/60',
                      item.pinned ? 'pr-[31px]' : 'pr-[35px]',
                      active ? 'bg-ink text-on-ink' : 'text-muted hover:bg-accent hover:text-main',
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
