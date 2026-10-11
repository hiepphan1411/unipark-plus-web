import { useCallback, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import { TabContextMenu } from './TabContextMenu';
import type { TabMenuItem } from './TabContextMenu';
import type { TabBarProps } from './TabBar';
import { buildTabMenu } from './tab-menu';
import { useTabDrag } from './use-tab-drag';

/** Chiều rộng cột + khoảng hở mép - AppShell dùng làm padding-right cho nội dung */
export const TAB_SIDEBAR_WIDTH = 252;

// ============================================================
// TabSidebar - cách hiển thị tab dạng cột dọc (chọn trong Cài đặt), nằm phía đối diện menu điều hướng.
// Cột cuộn được nên hiện đủ mọi tab, không cần gom vào dropdown như thanh nổi.
// ============================================================
export function TabSidebar({
  items,
  value,
  onSelect,
  onClose,
  onCloseOthers,
  onCloseRight,
  onCloseAll,
  onTogglePin,
  onNewTab,
  onReorder,
  side = 'right',
}: Omit<TabBarProps, 'onRestore'> & { side?: 'left' | 'right' }) {
  const tabRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const ids = items.map((t) => t.id);

  const { draggingId, dropTarget, dragProps } = useTabDrag({
    allIds: ids,
    visibleIds: ids,
    getElement: (id) => tabRefs.current[id] ?? null,
    axis: 'y',
    onReorder,
  });

  const menuItems = useMemo<TabMenuItem[]>(
    () =>
      menu
        ? buildTabMenu(items, menu.id, { onClose, onCloseOthers, onCloseRight, onCloseAll, onTogglePin })
        : [],
    [menu, items, onClose, onCloseAll, onCloseOthers, onCloseRight, onTogglePin],
  );
  const closeMenu = useCallback(() => setMenu(null), []);

  return (
    <aside
      aria-label="Tab đang mở"
      className={clsx(
        'glass fixed inset-y-5 z-35 flex w-[228px] animate-sidebar-in flex-col rounded-[28px] p-3',
        side === 'right' ? 'right-5' : 'left-5',
      )}
    >
      <header className="flex items-center gap-2 px-2 pt-1 pb-3">
        <span className="flex-1 text-[15px] font-semibold tracking-[-.015em] text-main">Tab đang mở</span>
        <span className="rounded-full bg-accent px-2 py-px text-[12px] font-semibold text-muted tabular-nums">
          {items.length}
        </span>
        <button
          type="button"
          title="Mở màn hình khác (Ctrl+K)"
          aria-label="Mở màn hình khác"
          onClick={onNewTab}
          className="grid h-8 w-8 place-items-center rounded-full text-brand transition-[background-color,transform] hover:bg-brand-soft active:scale-90"
        >
          <Icon name="plus" size={18} strokeWidth={2.2} />
        </button>
      </header>

      <div role="tablist" aria-orientation="vertical" className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
        {items.map((item) => {
          const active = item.id === value;
          const dropSide = dropTarget?.id === item.id ? dropTarget.side : null;
          return (
            <div
              key={item.id}
              ref={(el) => {
                tabRefs.current[item.id] = el;
              }}
              {...dragProps(item.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenu({ id: item.id, x: e.clientX, y: e.clientY });
              }}
              className={clsx(
                'group relative shrink-0 rounded-[12px]',
                draggingId === item.id && 'opacity-50',
                // Vạch chèn ngang phía trên/dưới tab khi kéo
                dropSide &&
                  'before:absolute before:inset-x-3 before:h-[3px] before:rounded-full before:bg-brand',
                dropSide === 'before' && 'before:-top-[3px]',
                dropSide === 'after' && 'before:-bottom-[3px]',
              )}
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
                  'flex h-10 w-full min-w-0 items-center gap-2.5 rounded-[12px] pr-9 pl-2.5 text-left text-[14.5px] tracking-[-.01em]',
                  'transition-[background-color,color] duration-200 ease-expo outline-offset-[-2px]',
                  active
                    ? 'bg-main/[0.075] font-semibold text-brand'
                    : 'font-medium text-body hover:bg-main/[0.045] hover:text-main',
                )}
              >
                <Icon name={item.icon} size={18} strokeWidth={active ? 2.1 : 1.8} className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.badge && <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-danger" />}
              </button>

              {item.pinned ? (
                <span
                  aria-hidden
                  title="Tab đã ghim"
                  className={clsx(
                    'pointer-events-none absolute top-1/2 right-3 -translate-y-1/2',
                    'text-muted',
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
                    'absolute top-1/2 right-2 grid h-[22px] w-[22px] -translate-y-1/2 place-items-center rounded-full',
                    'transition-[background-color,color,opacity] duration-200 ease-expo',
                    'text-muted hover:bg-main/10 hover:text-main',
                    !active && 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
                  )}
                >
                  <Icon name="close" size={12} strokeWidth={2.4} />
                </button>
              )}
            </div>
          );
        })}
        {items.length === 0 && (
          <p className="px-2 py-6 text-center text-[13px] leading-snug text-muted">Chưa mở tab nào. Bấm + hoặc Ctrl+K để mở.</p>
        )}
      </div>

      {menu && <TabContextMenu x={menu.x} y={menu.y} items={menuItems} onClose={closeMenu} />}
    </aside>
  );
}
