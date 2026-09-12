import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';

// ============================================================
// TabContextMenu - menu chuột phải của thanh tab.
//
// Render qua portal ra body: thanh tab có overflow-hidden (để bo tròn phần
// cuộn ngang) nên menu nằm bên trong sẽ bị cắt mất.
//
// Toạ độ nhận vào là điểm nhấn chuột; sau khi đo được kích thước thật menu tự
// lùi vào trong viewport để không tràn mép phải/mép dưới màn hình.
// ============================================================
export interface TabMenuItem {
  key: string;
  label: string;
  icon: IconName;
  disabled?: boolean;
  /** Tô màu cảnh báo - dùng cho hành động đóng sạch */
  danger?: boolean;
  /** Kẻ một đường phân nhóm phía trên mục này */
  separated?: boolean;
  onSelect: () => void;
}

interface TabContextMenuProps {
  x: number;
  y: number;
  items: TabMenuItem[];
  onClose: () => void;
}

/** Khoảng cách tối thiểu tới mép màn hình */
const EDGE = 10;

export function TabContextMenu({ x, y, items, onClose }: TabContextMenuProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [pos, setPos] = useState({ x, y });

  // Đo bằng offsetWidth/Height chứ không getBoundingClientRect: menu đang chạy
  // animation scale nên rect trả về kích thước giữa chừng
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    setPos({
      x: Math.max(EDGE, Math.min(x, window.innerWidth - el.offsetWidth - EDGE)),
      y: Math.max(EDGE, Math.min(y, window.innerHeight - el.offsetHeight - EDGE)),
    });
  }, [x, y]);

  // Mở menu là đưa focus vào mục đầu tiên để dùng được bàn phím ngay
  useEffect(() => {
    itemRefs.current.find((el) => el && !el.disabled)?.focus();
  }, []);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onClose);
    window.addEventListener('blur', onClose);
    // capture: bắt cả cuộn của thanh tab lẫn của trang
    window.addEventListener('scroll', onClose, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('blur', onClose);
      window.removeEventListener('scroll', onClose, true);
    };
  }, [onClose]);

  const move = useCallback((dir: 1 | -1) => {
    const usable = itemRefs.current.filter(
      (el): el is HTMLButtonElement => !!el && !el.disabled,
    );
    if (!usable.length) return;
    const i = usable.indexOf(document.activeElement as HTMLButtonElement);
    usable[(i + dir + usable.length) % usable.length]?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      move(1);
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(-1);
    }
  };

  return createPortal(
    <div
      ref={boxRef}
      role="menu"
      aria-label="Tuỳ chọn tab"
      onKeyDown={handleKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      style={{ left: pos.x, top: pos.y }}
      className="fixed z-50 min-w-[216px] origin-top-left animate-palette-in rounded-2xl
                 border border-subtle bg-surface p-1.5 shadow-palette"
    >
      {items.map((item, i) => (
        <Fragment key={item.key}>
          {item.separated && i > 0 && <div role="separator" className="my-1.5 h-px bg-subtle" />}
          <button
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              item.onSelect();
              onClose();
            }}
            className={clsx(
              'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left',
              'text-[13.5px] font-semibold tracking-[-.01em]',
              'transition-[background-color,color] duration-200 ease-expo',
              item.disabled
                ? 'cursor-not-allowed text-muted/45'
                : item.danger
                  ? 'text-danger hover:bg-danger/12 focus:bg-danger/12'
                  : 'text-body hover:bg-accent hover:text-main focus:bg-accent focus:text-main',
            )}
          >
            <Icon name={item.icon} size={16} strokeWidth={1.9} className="shrink-0 opacity-80" />
            <span className="flex-1 whitespace-nowrap">{item.label}</span>
          </button>
        </Fragment>
      ))}
    </div>,
    document.body,
  );
}
