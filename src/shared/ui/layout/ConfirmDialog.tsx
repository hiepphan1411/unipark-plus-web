import { useEffect, useRef } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';

// ============================================================
// ConfirmDialog — dialog xác nhận hành động nguy hiểm
//
// Dùng ease-expo + scale animation, overlay mờ.
// ============================================================
interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message?: string;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'brand';
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

const TONE_BTN = {
  danger: 'bg-danger hover:bg-danger/90 text-white',
  warning: 'bg-warning hover:bg-warning/90 text-white',
  brand: 'bg-brand hover:bg-brand-dark text-white',
} as const;

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  tone = 'danger',
  onConfirm,
  onCancel,
  loading,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Đóng khi nhấn Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-ink/40 backdrop-blur-sm animate-overlay-in"
        onClick={onCancel}
      />

      {/* Dialog */}
      <div
        ref={dialogRef}
        className={clsx(
          'relative z-10 mx-4 w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 shadow-palette',
          'animate-scale-in',
        )}
      >
        <div className="mb-4 flex items-start gap-3">
          <span
            className={clsx(
              'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
              tone === 'danger' && 'bg-[rgba(239,68,68,.12)] text-danger',
              tone === 'warning' && 'bg-[rgba(245,158,11,.12)] text-warning',
              tone === 'brand' && 'bg-brand-soft text-brand',
            )}
          >
            <Icon name="alert" size={20} strokeWidth={1.8} />
          </span>
          <div className="flex-1">
            <h3 className="text-base font-bold text-main">{title}</h3>
            {message && <p className="mt-1 text-sm leading-relaxed text-muted">{message}</p>}
            {children && <div className="mt-4">{children}</div>}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-body
                       transition-all duration-200 hover:bg-accent"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={clsx(
              'rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm',
              'transition-all duration-200 hover:-translate-y-px',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              TONE_BTN[tone],
            )}
          >
            {loading ? (
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
