import { useState } from 'react';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { Drawer } from '@shared/ui/Overlay';
import { Field, Textarea } from '@shared/ui/form/fields';
import { LEAVE_STATUS } from '@shared/constants/labels.constants';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatRange } from '@shared/utils/date-range.utils';
import type { GuardLeaveRequest, GuardLeaveReviewPayload, GuardLeaveStatus } from '@shared/models/admin.model';
import { useAdminLeaves, useReviewLeave } from '../libs/use-guard-leaves';

type Filter = GuardLeaveStatus | 'ALL';
type Decision = { leave: GuardLeaveRequest; status: GuardLeaveReviewPayload['status'] };

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'ALL', label: 'Tất cả' },
];

const DECISION_TEXT: Record<Decision['status'], { title: string; confirm: string }> = {
  APPROVED: { title: 'Duyệt đơn nghỉ?', confirm: 'Duyệt' },
  REJECTED: { title: 'Từ chối đơn nghỉ?', confirm: 'Từ chối' },
  CANCELLED: { title: 'Thu hồi đơn nghỉ?', confirm: 'Thu hồi' },
};

function guardName(leave: GuardLeaveRequest): string {
  return leave.guard.fullName ?? leave.guard.email;
}

// Cảnh báo trước khi xử lý vì duyệt sẽ gỡ ca, còn thu hồi không tự trả lại ca đã gỡ
function decisionMessage({ leave, status }: Decision): string {
  const period = formatRange({ from: leave.fromDate, to: leave.toDate });
  if (status === 'APPROVED' && leave.conflictingShifts > 0)
    return `${guardName(leave)} nghỉ ${period}. Duyệt sẽ gỡ ${leave.conflictingShifts} ca sắp tới của bảo vệ này, chạy Xếp tự động để xếp người thay.`;
  if (status === 'CANCELLED') return `${guardName(leave)} nghỉ ${period}. Các ca đã gỡ khi duyệt không tự xếp lại.`;
  return `${guardName(leave)} nghỉ ${period}.`;
}

// ============================================================
// LeaveReviewDrawer - Admin xử lý đơn xin nghỉ của bảo vệ
// ============================================================
export function LeaveReviewDrawer({ onClose }: { onClose: () => void }) {
  const [filter, setFilter] = useState<Filter>('PENDING');
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState('');
  const leaves = useAdminLeaves(filter === 'ALL' ? undefined : filter);
  const review = useReviewLeave();
  const items = leaves.data ?? [];

  const decide = (leave: GuardLeaveRequest, status: Decision['status']) => {
    review.reset();
    setNote('');
    setDecision({ leave, status });
  };

  const confirm = () => {
    if (!decision) return;
    review.mutate(
      { id: decision.leave.id, payload: { status: decision.status, note: note.trim() || undefined } },
      { onSettled: () => setDecision(null) },
    );
  };

  return (
    <Drawer open width="md" title="Đơn xin nghỉ" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <SegmentedControl value={filter} onChange={setFilter} options={FILTERS} />
        <ErrorBanner
          message={
            leaves.isError ? resolveApiErrorMessage(leaves.error) : review.error ? resolveApiErrorMessage(review.error) : null
          }
        />
        {!leaves.isLoading && items.length === 0 && <p className="px-1 text-[14px] text-muted">Không có đơn nào.</p>}
        {items.map((leave) => (
          <div key={leave.id} className="flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-main">{guardName(leave)}</p>
                <p className="text-[14px] text-body tabular-nums">{formatRange({ from: leave.fromDate, to: leave.toDate })}</p>
              </div>
              <Chip tone={LEAVE_STATUS[leave.status].tone}>{LEAVE_STATUS[leave.status].label}</Chip>
            </div>
            <p className="text-[14px] break-words text-body">{leave.reason}</p>
            {leave.conflictingShifts > 0 && (
              <p className="text-[13px] font-medium text-warning">Đang có {leave.conflictingShifts} ca trong những ngày này</p>
            )}
            {leave.reviewNote && <p className="text-[13px] break-words text-muted">Ghi chú: {leave.reviewNote}</p>}
            {leave.status === 'PENDING' && (
              <div className="mt-1 flex justify-end gap-2">
                <Button variant="danger" size="sm" onClick={() => decide(leave, 'REJECTED')}>
                  Từ chối
                </Button>
                <Button size="sm" onClick={() => decide(leave, 'APPROVED')}>
                  Duyệt
                </Button>
              </div>
            )}
            {leave.status === 'APPROVED' && (
              <div className="mt-1 flex justify-end">
                <Button variant="neutral" size="sm" onClick={() => decide(leave, 'CANCELLED')}>
                  Thu hồi
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={decision !== null}
        title={decision ? DECISION_TEXT[decision.status].title : ''}
        confirmLabel={decision ? DECISION_TEXT[decision.status].confirm : undefined}
        tone={decision?.status === 'APPROVED' ? 'default' : 'danger'}
        isConfirming={review.isPending}
        onConfirm={confirm}
        onCancel={() => setDecision(null)}
        message={
          decision && (
            <div className="flex flex-col gap-3 text-left">
              <p className="text-center">{decisionMessage(decision)}</p>
              <Field label="Ghi chú" htmlFor="leave-note">
                <Textarea id="leave-note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </div>
          )
        }
      />
    </Drawer>
  );
}
