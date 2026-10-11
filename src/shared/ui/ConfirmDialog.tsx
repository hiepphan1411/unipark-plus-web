import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import { Icon } from './layout/Icon';

// ============================================================
// ConfirmDialog - hộp xác nhận cùng dáng Dialog bên mobile: thẻ bo 30px giữa màn, tiêu đề và
// lời nhắn canh giữa, hai nút viên thuốc ngang (Huỷ trái, hành động phải).
// z-70: cao hơn CommandPalette (z-60), ngang Modal - mở từ trong Modal vẫn nằm trên vì vẽ sau.
// ============================================================
interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  isConfirming?: boolean;
  /** danger: nút xác nhận đỏ đặc + icon cảnh báo (khoá, xoá, thu hồi) */
  tone?: 'default' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Tiếp tục',
  cancelLabel = 'Huỷ',
  isConfirming = false,
  tone = 'default',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isConfirming) onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, isConfirming, onCancel]);

  if (!open) return null;

  return createPortal(
    <div
      onClick={() => !isConfirming && onCancel()}
      role="presentation"
      className="backdrop fixed inset-0 z-70 flex animate-overlay-in items-center justify-center px-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-[340px] animate-dialog-in rounded-[30px] bg-elevated px-4 pt-6 pb-4 shadow-popover"
      >
        <div className="flex flex-col items-center px-2 text-center">
          {tone === 'danger' && (
            <span className="mb-3 text-danger">
              <Icon name="alert" size={36} strokeWidth={1.8} />
            </span>
          )}
          <h2 className="text-[18px] leading-[23px] font-semibold tracking-[-.02em] text-main">{title}</h2>
          <div className="mt-1.5 text-[15px] leading-[21px] text-muted">{message}</div>
        </div>

        <div className="mt-5 flex gap-2.5">
          <Button variant="neutral" className="flex-1" onClick={onCancel} disabled={isConfirming}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'destructive' : 'primary'}
            className="flex-1"
            onClick={onConfirm}
            isLoading={isConfirming}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
