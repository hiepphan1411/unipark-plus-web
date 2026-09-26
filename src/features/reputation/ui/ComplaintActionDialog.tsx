import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { Icon } from '@shared/ui/layout';
import type { ComplaintAction, StaffComplaintDto } from '@shared/models/reputation.model';

interface ActionMeta {
  title: string;
  confirmLabel: string;
  hint: string;
  requireResult: boolean;
}

const ACTION_META: Record<ComplaintAction, ActionMeta> = {
  accept: {
    title: 'Chấp nhận khiếu nại',
    confirmLabel: 'Chấp nhận & hoàn điểm',
    hint: 'Hệ thống ghi sự kiện hoàn điểm mới, sự kiện vi phạm gốc vẫn giữ nguyên trong sổ.',
    requireResult: true,
  },
  reject: {
    title: 'Từ chối khiếu nại',
    confirmLabel: 'Từ chối',
    hint: 'Vi phạm được giữ nguyên. Người dùng nhận thông báo kèm lý do bạn nhập.',
    requireResult: true,
  },
  escalate: {
    title: 'Leo thang lên Admin',
    confirmLabel: 'Leo thang',
    hint: 'Sau khi leo thang, chỉ Admin mới xử lý được khiếu nại này.',
    requireResult: false,
  },
  'admin-accept': {
    title: 'Admin chấp nhận khiếu nại',
    confirmLabel: 'Chấp nhận & hoàn điểm',
    hint: 'Hệ thống ghi sự kiện hoàn điểm mới, sự kiện vi phạm gốc vẫn giữ nguyên trong sổ.',
    requireResult: true,
  },
  'admin-reject': {
    title: 'Admin từ chối khiếu nại',
    confirmLabel: 'Từ chối',
    hint: 'Vi phạm được giữ nguyên. Người dùng nhận thông báo kèm lý do bạn nhập.',
    requireResult: true,
  },
};

interface ComplaintActionDialogProps {
  complaint: StaffComplaintDto | null;
  action: ComplaintAction | null;
  isProcessing: boolean;
  errorMessage: string | null;
  onConfirm: (ketQua: string) => void;
  onCancel: () => void;
}

// ============================================================
// ComplaintActionDialog - nhập ketQua (bắt buộc với chấp nhận/từ chối) trước khi gửi
// ============================================================
export function ComplaintActionDialog({
  complaint,
  action,
  isProcessing,
  errorMessage,
  onConfirm,
  onCancel,
}: ComplaintActionDialogProps) {
  const [ketQua, setKetQua] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setKetQua('');
    setLocalError(null);
  }, [complaint?.id, action]);

  if (!complaint || !action) return null;
  const meta = ACTION_META[action];

  const handleConfirm = () => {
    if (meta.requireResult && !ketQua.trim()) {
      setLocalError('Vui lòng nhập kết quả xử lý.');
      return;
    }
    onConfirm(ketQua.trim());
  };

  return (
    <div
      onClick={onCancel}
      role="presentation"
      className="fixed inset-0 z-70 flex animate-overlay-in items-center justify-center bg-ink/40 px-5 backdrop-blur-[6px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={meta.title}
        className="w-full max-w-[460px] animate-palette-in rounded-2xl border border-subtle bg-surface p-5 shadow-palette"
      >
        <div className="mb-3 flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
            <Icon name="flag" size={18} strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-main">{meta.title}</h2>
            <p className="truncate text-xs text-muted">
              {complaint.hoTenNguoiDung ?? `Người dùng #${complaint.userId}`}
            </p>
          </div>
        </div>

        <p className="mb-3 text-sm leading-relaxed text-body">{meta.hint}</p>

        <label htmlFor="complaint-result" className="mb-1.5 block text-xs font-semibold text-main">
          Kết quả xử lý{meta.requireResult ? ' *' : ' (không bắt buộc)'}
        </label>
        <textarea
          id="complaint-result"
          rows={4}
          value={ketQua}
          onChange={(e) => {
            setKetQua(e.target.value);
            setLocalError(null);
          }}
          placeholder="Vd: Ảnh camera cho thấy xe đậu đúng ô, AI nhận nhầm do bóng râm"
          className={clsx(
            'w-full resize-none rounded-xl border bg-page p-3 text-sm text-main outline-none transition-colors placeholder:text-muted focus:border-brand',
            localError ? 'border-danger' : 'border-subtle',
          )}
        />

        {(localError ?? errorMessage) && (
          <p className="mt-2 text-xs text-danger" role="alert">
            {localError ?? errorMessage}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onCancel} disabled={isProcessing}>
            Hủy
          </Button>
          <Button
            variant={action.endsWith('reject') ? 'danger' : 'primary'}
            onClick={handleConfirm}
            isLoading={isProcessing}
          >
            {meta.confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
