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
        <div className="inline-flex gap-1 rounded-xl border border-subtle bg-accent p-1">
          {STATUSES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => changeStatus(value)}
              className={clsx(
                'rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors duration-150',
                status === value ? 'bg-surface text-main shadow-card' : 'text-muted',
              )}
            >
              {COMPLAINT_STATUS_LABELS[value]}
            </button>
          ))}
        </div>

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
                'rounded-full border px-3 py-1 text-xs font-semibold transition-colors duration-150',
                source === item.value
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-subtle text-muted hover:border-strong',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <span className="ml-auto flex items-center gap-2 text-xs text-muted">
          <span
            className={clsx(
              'h-2 w-2 rounded-full',
              isConnected ? 'animate-status-pulse bg-success' : 'bg-strong',
            )}
          />
          {isConnected ? 'Đang nhận realtime' : 'Mất kết nối realtime'}
          {newCount > 0 && (
            <button
              type="button"
              onClick={clearNewCount}
              className="rounded-full bg-warning/10 px-2 py-0.5 font-semibold text-warning"
            >
              {newCount} mới
            </button>
          )}
        </span>
      </div>

      {errorMessage && (
        <div className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger" role="alert">
          {errorMessage}
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-muted">Đang tải khiếu nại…</p>
      ) : complaints.length === 0 ? (
        <Panel>
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <Icon name="check" size={22} className="text-success" />
            <p className="text-sm font-semibold text-main">Không có khiếu nại nào</p>
            <p className="text-xs text-muted">
              Mục "{COMPLAINT_STATUS_LABELS[status]}" đang trống.
            </p>
          </div>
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
