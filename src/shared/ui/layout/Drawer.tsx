import { useEffect } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';

// ============================================================
// Drawer — panel trượt từ bên phải
//
// Dùng cho chi tiết vi phạm, chi tiết người dùng, cấu hình camera...
// ============================================================
interface DrawerProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Bề rộng drawer */
  width?: string;
}

export function Drawer({ open, title, onClose, children, width = 'max-w-md' }: DrawerProps) {
  // Đóng khi nhấn Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Chặn scroll body khi mở
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Overlay */}
      <div
        className="flex-1 bg-ink/30 backdrop-blur-sm animate-overlay-in"
        onClick={onClose}
      />

      {/* Drawer panel */}
      <aside
        className={clsx(
          'flex h-full w-full flex-col border-l border-subtle bg-surface shadow-palette',
          'animate-slide-right',
          width,
        )}
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between border-b border-subtle px-5 py-4">
          <h2 className="text-base font-bold tracking-[-.01em] text-main">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted
                       transition-colors hover:bg-accent hover:text-main"
          >
            <Icon name="close" size={18} strokeWidth={2} />
          </button>
        </header>

        {/* Body — cuộn được */}
        <div className="flex-1 overflow-y-auto p-5">
          {children}
        </div>
      </aside>
    </div>
  );
}
