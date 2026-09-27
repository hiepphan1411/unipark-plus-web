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
const DRAWER_WIDTH = { sm: 'max-w-[400px]', md: 'max-w-[520px]', lg: 'max-w-[680px]', xl: 'max-w-[860px]' };

function Header({ title, subtitle, onClose }: { title: string; subtitle?: ReactNode; onClose: () => void }) {
  return (
    <header className="flex items-start gap-3 border-b border-subtle px-5 py-4">
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-base font-semibold tracking-[-.01em] text-main">{title}</h2>
        {subtitle && <div className="mt-0.5 text-xs text-muted">{subtitle}</div>}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-accent hover:text-main"
      >
        <Icon name="close" size={15} />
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
      className="fixed inset-0 z-70 flex animate-overlay-in items-center justify-center bg-ink/40 p-4 backdrop-blur-[6px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={clsx(
          'flex max-h-[calc(100vh-2rem)] w-full animate-palette-in flex-col rounded-2xl border border-subtle bg-surface shadow-palette',
          MODAL_WIDTH[width],
        )}
      >
        <Header title={title} subtitle={subtitle} onClose={onClose} />
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex justify-end gap-2.5 border-t border-subtle px-5 py-3.5">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

// ============================================================
// Drawer - bảng chi tiết trượt từ phải (xem chi tiết tài khoản, giao dịch, phiên gửi xe)
// ============================================================
export function Drawer({ open, title, subtitle, onClose, children, footer, width = 'md' }: OverlayProps) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div
      role="presentation"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-70 flex animate-overlay-in justify-end bg-ink/30 backdrop-blur-[3px]"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={clsx(
          'flex h-full w-full animate-sidebar-in flex-col border-l border-subtle bg-surface shadow-palette',
          DRAWER_WIDTH[width],
        )}
      >
        <Header title={title} subtitle={subtitle} onClose={onClose} />
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2.5 border-t border-subtle px-5 py-3.5">{footer}</footer>}
      </aside>
    </div>,
    document.body,
  );
}
