import { useState } from 'react';
import { Button } from '@shared/ui/Button';
import { ErrorBanner } from '@shared/ui/Chip';
import { Modal } from '@shared/ui/Overlay';
import { Field, TextInput, Textarea } from '@shared/ui/form/fields';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { todayIso } from '@shared/utils/date-range.utils';
import { useMyLeaveMutations } from '../libs/use-guard-leaves';

// ============================================================
// LeaveRequestModal - bảo vệ gửi đơn xin nghỉ. Trang chỉ mount khi mở nên mỗi lần mở là form trống.
// ============================================================
export function LeaveRequestModal({ onClose }: { onClose: () => void }) {
  const { create } = useMyLeaveMutations();
  const today = todayIso();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const valid = fromDate && toDate && fromDate <= toDate && reason.trim();

  const submit = () => create.mutate({ fromDate, toDate, reason: reason.trim() }, { onSuccess: onClose });

  return (
    <Modal
      open
      onClose={onClose}
      title="Xin nghỉ"
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={create.isPending}>
            Hủy
          </Button>
          <Button onClick={submit} isLoading={create.isPending} disabled={!valid}>
            Gửi đơn
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBanner message={create.error ? resolveApiErrorMessage(create.error) : null} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Từ ngày" required htmlFor="leave-from">
            <TextInput
              id="leave-from"
              type="date"
              min={today}
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                if (!toDate) setToDate(e.target.value);
              }}
            />
          </Field>
          <Field label="Đến ngày" required htmlFor="leave-to">
            <TextInput id="leave-to" type="date" min={fromDate || today} value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </Field>
        </div>
        <Field label="Lý do" required htmlFor="leave-reason">
          <Textarea id="leave-reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
