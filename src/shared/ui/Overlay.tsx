import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { Icon } from './layout/Icon';

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    // Khóa cuộn trang nền khi đang mở hộp thoại
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);
}

interface OverlayProps {
  open: boolean;
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: 'sm' | 'md' | 'lg' | 'xl';
}

const MODAL_WIDTH = { sm: 'max-w-[420px]', md: 'max-w-[560px]', lg: 'max-w-[760px]', xl: 'max-w-[980px]' };
const DRAWER_WIDTH = { sm: 'max-w-[420px]', md: 'max-w-[540px]', lg: 'max-w-[700px]', xl: 'max-w-[880px]' };

/** Đầu bảng kiểu Sheet bên mobile: tiêu đề lớn đậm, nút đóng tròn nền xám bên phải */
function Header({ title, subtitle, onClose }: { title: string; subtitle?: ReactNode; onClose: () => void }) {
  return (
    <header className="flex items-start gap-3 px-6 pt-6 pb-4">
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-[22px] leading-tight font-bold tracking-[-.025em] text-main">{title}</h2>
        {subtitle && <div className="mt-1.5 text-[14px] leading-snug text-muted">{subtitle}</div>}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng"
        className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-accent text-muted transition-[background-color,color,transform] duration-200 hover:bg-main/10 hover:text-main active:scale-90"
      >
        <Icon name="close" size={14} strokeWidth={2.6} />
      </button>
    </header>
  );
}

// ============================================================
// Modal - hộp thoại giữa màn hình (form thêm/sửa). z-70 trên bảng lệnh ⌘K (z-60)
// ============================================================
export function Modal({ open, title, subtitle, onClose, children, footer, width = 'md' }: OverlayProps) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div
      role="presentation"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="backdrop fixed inset-0 z-70 flex animate-overlay-in items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={clsx(
          // bg-elevated dày hơn bg-surface: hộp thoại nằm đè lên ảnh camera nền đen, kính mỏng sẽ loang màu
          'flex max-h-[calc(100vh-2rem)] w-full animate-dialog-in flex-col rounded-sheet bg-elevated shadow-popover',
          MODAL_WIDTH[width],
        )}
      >
        <Header title={title} subtitle={subtitle} onClose={onClose} />
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5">{children}</div>
        {footer && <footer className="flex justify-end gap-2.5 px-6 pt-1 pb-6">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

// ============================================================
// Drawer - bảng chi tiết trượt từ phải (xem chi tiết tài khoản, giao dịch, phiên gửi xe).
// Thẻ nổi cách mép 12px, bo 28px như bảng trượt của iPad.
// ============================================================
export function Drawer({ open, title, subtitle, onClose, children, footer, width = 'md' }: OverlayProps) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div
      role="presentation"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="backdrop fixed inset-0 z-70 flex animate-overlay-in justify-end p-3"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={clsx(
          'flex h-full w-full animate-drawer-in flex-col overflow-hidden rounded-sheet bg-page shadow-popover',
          DRAWER_WIDTH[width],
        )}
      >
        <Header title={title} subtitle={subtitle} onClose={onClose} />
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
        {footer && (
          <footer className="flex flex-wrap justify-end gap-2.5 border-t border-subtle bg-surface/80 px-5 py-4 backdrop-blur-xl">
            {footer}
          </footer>
        )}
      </aside>
    </div>,
    document.body,
  );
}
