import { useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { Pager } from '@shared/ui/Pager';
import { SearchInput } from '@shared/ui/form/fields';
import { Icon } from '@shared/ui/layout';
import { useDebouncedValue } from '@shared/hooks/use-debounced-value';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime, formatNumber } from '@shared/utils/format.utils';
import { useAuthStore } from '@shared/store/auth.store';
import { UserRole } from '@shared/models/user.model';
import type { AdminRfidCardBatch, AdminRfidCardRequest, RfidRequestStatus } from '@shared/models/admin.model';
import { useRfidBatches, useRfidRequestMutations, useRfidRequests } from '../libs/use-rfid-issuance';
import { BatchFormModal, type BatchDraft } from './BatchFormModal';
import { IssueCardModal, RejectRequestModal } from './RequestActionModals';
import { REQUEST_STATUS, REQUEST_TYPE_LABEL } from '../libs/rfid-issuance.labels';
import { BatchStatusChip, RequestStatusChip } from './StatusChips';

const BATCH_PAGE_SIZE = 6;
const REQUEST_PAGE_SIZE = 15;
type StatusFilter = RfidRequestStatus | 'all';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'PENDING', label: REQUEST_STATUS.PENDING.label },
  { value: 'APPROVED', label: REQUEST_STATUS.APPROVED.label },
  { value: 'ISSUED', label: REQUEST_STATUS.ISSUED.label },
  { value: 'REJECTED', label: REQUEST_STATUS.REJECTED.label },
  { value: 'CANCELLED', label: REQUEST_STATUS.CANCELLED.label },
  { value: 'all', label: 'Tất cả' },
];

// ============================================================
// RfidCardIssuancePage - "Cấp thẻ theo đợt": Admin mở đợt đăng ký, SV/GV đăng ký trên app,
// Admin/Bảo vệ duyệt rồi quẹt thẻ vừa in để cấp. Chọn một đợt để lọc danh sách yêu cầu.
// ============================================================
export function RfidCardIssuancePage() {
  const isAdmin = useAuthStore((s) => s.user?.role) === UserRole.ADMIN;
  const [batchPage, setBatchPage] = useState(1);
  const [pickedBatch, setPickedBatch] = useState<AdminRfidCardBatch | null>(null);
  const [batchDraft, setBatchDraft] = useState<BatchDraft>(null);

  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [issuing, setIssuing] = useState<AdminRfidCardRequest | null>(null);
  const [rejecting, setRejecting] = useState<AdminRfidCardRequest | null>(null);

  const q = useDebouncedValue(keyword);
  const batches = useRfidBatches({ page: batchPage, limit: BATCH_PAGE_SIZE });
  const batchItems = batches.data?.items ?? [];
  // Lấy bản mới nhất trong danh sách (vừa sửa tên/số suất), đợt nằm ở trang khác thì giữ bản đã chọn
  const selectedBatch = batchItems.find((b) => b.id === pickedBatch?.id) ?? pickedBatch;
  const requests = useRfidRequests({
    batchId: selectedBatch?.id,
    status: status === 'all' ? undefined : status,
    q,
    page,
    limit: REQUEST_PAGE_SIZE,
  });
  const { approve } = useRfidRequestMutations();

  const selectBatch = (batch: AdminRfidCardBatch | null) => {
    setPickedBatch(batch);
    setPage(1);
  };

  const columns: Column<AdminRfidCardRequest>[] = [
    {
      key: 'user',
      header: 'Người đăng ký',
      cell: (r) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium text-main">{r.user ? (r.user.fullName ?? r.user.email) : 'Tài khoản đã xoá'}</span>
          <span className="mt-0.5 block truncate text-[13px] text-muted">
            {[r.user?.userIdNumber, r.user?.email].filter(Boolean).join(', ')}
          </span>
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Loại',
      cell: (r) => (
        <span className="block">
          <span className="block text-body">{REQUEST_TYPE_LABEL[r.type]}</span>
          {!selectedBatch && r.batchName && <span className="mt-0.5 block truncate text-[13px] text-muted">{r.batchName}</span>}
        </span>
      ),
    },
    {
      key: 'created',
      header: 'Đăng ký lúc',
      cell: (r) => <span className="whitespace-nowrap text-muted tabular-nums">{formatDateTime(r.createdAt)}</span>,
    },
    { key: 'status', header: 'Trạng thái', cell: (r) => <RequestStatusChip status={r.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (r) => renderActions(r),
    },
  ];

  // Hàm vẽ thường (không phải component) để ô thao tác không bị gỡ/gắn lại mỗi lần render
  function renderActions(request: AdminRfidCardRequest) {
    if (request.status === 'ISSUED') {
      return <span className="font-mono text-[13px] font-semibold text-main">{request.cardUid}</span>;
    }
    if (request.status === 'REJECTED') {
      return (
        <span className="block max-w-[220px] truncate text-[13px] text-muted" title={request.rejectReason ?? undefined}>
          {request.rejectReason}
        </span>
      );
    }
    if (request.status === 'CANCELLED') return <span className="text-muted">–</span>;
    const approving = approve.isPending && approve.variables === request.id;
    return (
      <span className="inline-flex justify-end gap-1.5 whitespace-nowrap">
        {request.status === 'PENDING' && (
          <Button size="sm" variant="secondary" isLoading={approving} onClick={() => approve.mutate(request.id)}>
            Duyệt
          </Button>
        )}
        <Button size="sm" onClick={() => setIssuing(request)}>
          Cấp thẻ
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setRejecting(request)}>
          Từ chối
        </Button>
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <SectionHeading
          title="Đợt đăng ký"
          subtitle="Thẻ in theo lô nên chỉ nhận đăng ký trong đợt đang mở. Bấm một đợt để xem yêu cầu của đợt đó."
          aside={
            isAdmin && (
              <Button size="sm" leftIcon={<Icon name="plus" size={15} strokeWidth={2.4} />} onClick={() => setBatchDraft({})}>
                Mở đợt mới
              </Button>
            )
          }
        />
        <ErrorBanner message={batches.isError ? resolveApiErrorMessage(batches.error) : null} />
        {batches.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[168px] animate-pulse rounded-card bg-surface shadow-card" />
            ))}
          </div>
        ) : batchItems.length === 0 ? (
          <div className="rounded-card bg-surface px-6 py-10 text-center shadow-card">
            <p className="text-[15px] font-semibold text-main">Chưa có đợt đăng ký nào</p>
            <p className="mt-1 text-[13.5px] text-muted">
              {isAdmin ? 'Mở một đợt để sinh viên, giảng viên đăng ký thẻ trên app.' : 'Quản trị viên chưa mở đợt đăng ký thẻ.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {batchItems.map((batch) => (
              <BatchCard
                key={batch.id}
                batch={batch}
                selected={selectedBatch?.id === batch.id}
                onSelect={() => selectBatch(selectedBatch?.id === batch.id ? null : batch)}
                onEdit={isAdmin ? () => setBatchDraft({ batch }) : undefined}
              />
            ))}
          </div>
        )}
        <Pager page={batchPage} limit={BATCH_PAGE_SIZE} total={batches.data?.total ?? 0} onChange={setBatchPage} />
      </section>

      <section className="flex flex-col gap-3">
        <SectionHeading
          title="Yêu cầu cấp thẻ"
          subtitle={
            selectedBatch ? (
              <>
                Đợt <span className="font-medium text-main">{selectedBatch.name}</span>
                <button type="button" onClick={() => selectBatch(null)} className="ml-2 font-medium text-brand hover:opacity-70">
                  Xem tất cả đợt
                </button>
              </>
            ) : (
              'Tất cả các đợt. Chờ duyệt lên đầu, ai đăng ký trước xếp trước.'
            )
          }
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={keyword}
            onChange={(v) => (setKeyword(v), setPage(1))}
            placeholder="Tên, email, MSSV hoặc UID đã cấp"
            className="w-full sm:w-[300px]"
          />
          <SegmentedControl value={status} onChange={(v) => (setStatus(v), setPage(1))} options={STATUS_OPTIONS} />
        </div>
        <ErrorBanner
          message={
            requests.isError
              ? resolveApiErrorMessage(requests.error)
              : approve.isError
                ? resolveApiErrorMessage(approve.error)
                : null
          }
        />
        <DataTable
          columns={columns}
          rows={requests.data?.items ?? []}
          rowKey={(r) => r.id}
          isLoading={requests.isLoading}
          isFetching={requests.isFetching}
          emptyText={status === 'PENDING' ? 'Không còn yêu cầu nào chờ duyệt.' : 'Không có yêu cầu phù hợp bộ lọc.'}
          minWidth={820}
        />
        <Pager page={page} limit={REQUEST_PAGE_SIZE} total={requests.data?.total ?? 0} onChange={setPage} />
      </section>

      <BatchFormModal
        draft={batchDraft}
        onClose={() => setBatchDraft(null)}
        onDeleted={(id) => selectedBatch?.id === id && selectBatch(null)}
      />
      <IssueCardModal request={issuing} onClose={() => setIssuing(null)} />
      <RejectRequestModal request={rejecting} onClose={() => setRejecting(null)} />
    </div>
  );
}

function SectionHeading({ title, subtitle, aside }: { title: string; subtitle?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end gap-x-3 gap-y-2 px-1">
      <div className="min-w-0 flex-1">
        <h2 className="text-[19px] leading-tight font-semibold tracking-[-.022em] text-main">{title}</h2>
        {subtitle && <p className="mt-1 text-[13.5px] text-muted">{subtitle}</p>}
      </div>
      {aside}
    </header>
  );
}

// ============================================================
// BatchCard - một đợt: trạng thái, khung thời gian, thanh suất đã dùng và số yêu cầu theo trạng thái
// ============================================================
function BatchCard({
  batch,
  selected,
  onSelect,
  onEdit,
}: {
  batch: AdminRfidCardBatch;
  selected: boolean;
  onSelect: () => void;
  onEdit?: () => void;
}) {
  const { counts } = batch;
  const taken = counts.pending + counts.approved + counts.issued;
  const percent = batch.capacity ? Math.min(100, Math.round((taken / batch.capacity) * 100)) : 0;

  return (
    <div
      className={clsx(
        'flex min-w-0 flex-col rounded-card bg-surface shadow-card transition-[outline-color,box-shadow] duration-300 ease-expo',
        'outline-2 outline-offset-0 outline-solid',
        selected ? 'outline-brand' : 'outline-transparent hover:shadow-lift',
      )}
    >
      <button type="button" onClick={onSelect} aria-pressed={selected} className="flex min-w-0 flex-col gap-3 p-5 pb-3 text-left">
        <span className="flex items-start gap-3">
          <span className="min-w-0 flex-1 truncate text-[16px] font-semibold tracking-[-.02em] text-main">{batch.name}</span>
          <BatchStatusChip status={batch.status} />
        </span>
        <span className="text-[13px] leading-snug text-muted tabular-nums">
          {formatDateTime(batch.registrationStartAt)} – {formatDateTime(batch.registrationEndAt)}
        </span>
        {batch.capacity ? (
          <span className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between text-[13px]">
              <span className="font-semibold text-main tabular-nums">
                {formatNumber(taken)}/{formatNumber(batch.capacity)} suất
              </span>
              <span className="text-muted">còn {formatNumber(batch.remaining ?? 0)}</span>
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-accent">
              <span className="block h-full rounded-full bg-brand transition-[width] duration-500 ease-expo" style={{ width: `${percent}%` }} />
            </span>
          </span>
        ) : (
          <span className="text-[13px] text-main">
            <span className="font-semibold tabular-nums">{formatNumber(taken)}</span> đăng ký, không giới hạn suất
          </span>
        )}
      </button>
      <div className="mt-auto flex items-center gap-3 border-t border-subtle px-5 py-3 text-[13px]">
        <span className="min-w-0 flex-1 truncate text-muted">
          {counts.pending} chờ duyệt, {counts.approved} chờ nhận, {counts.issued} đã cấp
        </span>
        {onEdit && (
          <button type="button" onClick={onEdit} className="font-medium text-brand hover:opacity-70">
            Sửa
          </button>
        )}
      </div>
    </div>
  );
}
