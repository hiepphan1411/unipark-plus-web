import { useState } from 'react';
import { clsx } from 'clsx';
import { Icon, Panel } from '@shared/ui/layout';
import { UserRole } from '@shared/models/user.model';
import { useAuthStore } from '@shared/store/auth.store';
import type {
  ComplaintAction,
  ComplaintSource,
  ComplaintStatus,
  StaffComplaintDto,
} from '@shared/models/reputation.model';
import { useComplaints, useProcessComplaint } from '../libs/use-complaints';
import { useReputationRealtime } from '../libs/use-reputation-realtime';
import { REPUTATION_HUB_EVENTS } from '@shared/services/reputation-hub';
import { COMPLAINT_STATUS_LABELS } from '../libs/reputation.labels';
import { ComplaintCard } from './ComplaintCard';
import { ComplaintActionDialog } from './ComplaintActionDialog';
import { Pager } from '@shared/ui/Pager';
import { ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { EmptyState } from '@shared/ui/List';
import { Spinner } from '@shared/ui/LoadingSpinner';

const PAGE_SIZE = 10;
const STATUSES: ComplaintStatus[] = ['PENDING', 'ESCALATED', 'ACCEPTED', 'REJECTED'];
const HUB_EVENTS = [
  REPUTATION_HUB_EVENTS.VIOLATION_NEW,
  REPUTATION_HUB_EVENTS.COMPLAINT_NEW,
  REPUTATION_HUB_EVENTS.COMPLAINT_UPDATED,
] as const;
const SOURCES: { value: ComplaintSource | undefined; label: string }[] = [
  { value: undefined, label: 'Tất cả' },
  { value: 'SYSTEM_REVIEW', label: 'AI phát hiện' },
  { value: 'USER', label: 'Người dùng' },
];

// Bảo vệ xử lý PENDING, Admin xử lý ESCALATED - khớp phân quyền BE
function actionsFor(role: string | undefined, status: ComplaintStatus): ComplaintAction[] {
  if (role === UserRole.SECURITY && status === 'PENDING') return ['accept', 'reject', 'escalate'];
  if (role === UserRole.ADMIN && status === 'ESCALATED') return ['admin-accept', 'admin-reject'];
  return [];
}

// ============================================================
// ComplaintsPage - "Khiếu nại uy tín" cho Bảo vệ/Admin
// ============================================================
export function ComplaintsPage() {
  const role = useAuthStore((s) => s.user?.role);
  const [status, setStatus] = useState<ComplaintStatus>(
    role === UserRole.ADMIN ? 'ESCALATED' : 'PENDING',
  );
  const [source, setSource] = useState<ComplaintSource | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<{ complaint: StaffComplaintDto; action: ComplaintAction } | null>(null);

  const { complaints, total, isLoading, isFetching, errorMessage } = useComplaints({
    trangThai: status,
    nguon: source,
    page,
    limit: PAGE_SIZE,
  });
  const { process, isProcessing, errorMessage: processError, reset } = useProcessComplaint();
  const { newCount, isConnected, clearNewCount } = useReputationRealtime(HUB_EVENTS);

  const changeStatus = (next: ComplaintStatus) => {
    setStatus(next);
    setPage(1);
    clearNewCount();
  };

  const handleConfirm = (ketQua: string) => {
    if (!selected) return;
    process(
      { id: selected.complaint.id, action: selected.action, ketQua: ketQua || undefined },
      { onSuccess: () => setSelected(null) },
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl
          value={status}
          onChange={changeStatus}
          options={STATUSES.map((value) => ({ value, label: COMPLAINT_STATUS_LABELS[value] }))}
        />

        <div className="flex gap-1.5">
          {SOURCES.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setSource(item.value);
                setPage(1);
              }}
              className={clsx(
                'h-8 rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-150',
                source === item.value ? 'bg-brand-soft text-brand' : 'bg-accent text-muted hover:text-main',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <span className="ml-auto flex items-center gap-2 text-[13px] text-muted">
          <span
            className={clsx(
              'h-2 w-2 rounded-full',
              isConnected ? 'animate-status-pulse bg-success' : 'bg-faint',
            )}
          />
          {isConnected ? 'Đang nhận realtime' : 'Mất kết nối realtime'}
          {newCount > 0 && (
            <button
              type="button"
              onClick={clearNewCount}
              className="rounded-full bg-danger px-2.5 py-0.5 text-[12.5px] font-semibold text-white"
            >
              {newCount} mới
            </button>
          )}
        </span>
      </div>

      <ErrorBanner message={errorMessage} />

      {isLoading ? (
        <div className="flex justify-center py-16 text-muted">
          <Spinner size={22} />
        </div>
      ) : complaints.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Icon name="check" size={28} strokeWidth={2.2} className="text-success" />}
            title="Không có khiếu nại nào"
            description={`Mục "${COMPLAINT_STATUS_LABELS[status]}" đang trống.`}
          />
        </Panel>
      ) : (
        <div className={clsx('flex flex-col gap-3 transition-opacity', isFetching && 'opacity-70')}>
          {complaints.map((complaint) => (
            <ComplaintCard
              key={complaint.id}
              complaint={complaint}
              actions={actionsFor(role, complaint.trangThai)}
              onAction={(c, action) => {
                reset();
                setSelected({ complaint: c, action });
              }}
            />
          ))}
        </div>
      )}

      <Pager page={page} limit={PAGE_SIZE} total={total} onChange={setPage} />

      <ComplaintActionDialog
        complaint={selected?.complaint ?? null}
        action={selected?.action ?? null}
        isProcessing={isProcessing}
        errorMessage={processError}
        onConfirm={handleConfirm}
        onCancel={() => setSelected(null)}
      />
    </div>
  );
}
