import { useEffect, useState } from 'react';
import { Button } from '@shared/ui/Button';
import { Field, Textarea } from '@shared/ui/form/fields';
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
      className="backdrop fixed inset-0 z-70 flex animate-overlay-in items-center justify-center px-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={meta.title}
        className="w-full max-w-[440px] animate-dialog-in rounded-[30px] bg-elevated px-5 pt-6 pb-5 shadow-popover"
      >
        <div className="mb-4 text-center">
          <h2 className="text-[18px] leading-[23px] font-semibold tracking-[-.02em] text-main">{meta.title}</h2>
          <p className="mt-0.5 truncate text-[14px] text-muted">
            {complaint.hoTenNguoiDung ?? `Người dùng #${complaint.userId}`}
          </p>
          <p className="mt-2.5 text-[14px] leading-relaxed text-body">{meta.hint}</p>
        </div>

        <Field
          label={`Kết quả xử lý${meta.requireResult ? '' : ' (không bắt buộc)'}`}
          required={meta.requireResult}
          htmlFor="complaint-result"
          error={localError ?? errorMessage}
        >
          <Textarea
            id="complaint-result"
            rows={4}
            value={ketQua}
            invalid={!!localError}
            onChange={(e) => {
              setKetQua(e.target.value);
              setLocalError(null);
            }}
            placeholder="Vd: Ảnh camera cho thấy xe đậu đúng ô, AI nhận nhầm do bóng râm"
          />
        </Field>

        <div className="mt-5 flex gap-2.5">
          <Button variant="neutral" className="flex-1" onClick={onCancel} disabled={isProcessing}>
            Hủy
          </Button>
          <Button
            className="flex-1"
            variant={action.endsWith('reject') ? 'destructive' : 'primary'}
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
