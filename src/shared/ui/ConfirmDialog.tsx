import type { ReactNode } from "react";
import { Button } from "./Button";
import { Icon } from "./layout/Icon";

// ============================================================
// ConfirmDialog - Đặt z-70, cao hơn CommandPalette (z-60, mốc cao nhất hiện có của shell).
// ============================================================
interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  isConfirming?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Tiếp tục",
  cancelLabel = "Hủy",
  isConfirming = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      onClick={onCancel}
      role="presentation"
      className="fixed inset-0 z-70 flex animate-overlay-in items-center justify-center bg-ink/40 px-5 backdrop-blur-[6px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-[420px] animate-palette-in rounded-2xl border border-subtle bg-surface p-5 shadow-palette"
      >
        <div className="mb-3 flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-warning/10 text-warning">
            <Icon name="bell" size={18} strokeWidth={1.9} />
          </span>
          <h2 className="text-sm font-semibold text-main">{title}</h2>
        </div>

        <div className="mb-5 text-sm leading-relaxed text-body">{message}</div>

        <div className="flex justify-end gap-2.5">
          <Button
            variant="secondary"
            onClick={onCancel}
            disabled={isConfirming}
          >
            {cancelLabel}
          </Button>
          <Button
            variant="primary"
            onClick={onConfirm}
            isLoading={isConfirming}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
