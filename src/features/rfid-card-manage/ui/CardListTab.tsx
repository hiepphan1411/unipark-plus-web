import { useState } from 'react';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { Pager } from '@shared/ui/Pager';
import { SearchInput } from '@shared/ui/form/fields';
import { useDebouncedValue } from '@shared/hooks/use-debounced-value';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime } from '@shared/utils/format.utils';
import type { ChipTone } from '@shared/ui/Chip';
import type {
  RfidCardAction,
  RfidCardItem,
  RfidCardListFilter,
  RfidCardStatus,
  RfidHistoryItem,
} from '@shared/models/admin.model';
import { useRfidCardList, useRfidHistory } from '../libs/use-rfid-admin';

const PAGE_SIZE = 15;
type StatusFilter = 'all' | RfidCardListFilter;

const CARD_STATUS: Record<RfidCardStatus, { label: string; tone: ChipTone }> = {
  ACTIVE: { label: 'Đang dùng', tone: 'success' },
  LOCKED: { label: 'Chủ thẻ đang khoá', tone: 'warning' },
  LOST: { label: 'Đã báo mất', tone: 'danger' },
  REVOKED: { label: 'Đã thu hồi', tone: 'neutral' },
};

const HISTORY_ACTION: Record<RfidCardAction, { label: string; tone: ChipTone }> = {
  ASSIGN: { label: 'Gán thẻ', tone: 'success' },
  REVOKE: { label: 'Thu hồi', tone: 'danger' },
  LOCK: { label: 'Chủ thẻ khoá', tone: 'warning' },
  UNLOCK: { label: 'Chủ thẻ mở khoá', tone: 'info' },
  REPORT_LOST: { label: 'Báo mất', tone: 'danger' },
};

const CARD_COLUMNS: Column<RfidCardItem>[] = [
  { key: 'uid', header: 'UID thẻ', cell: (c) => <span className="font-mono font-semibold text-main">{c.cardUid}</span> },
  {
    key: 'owner',
    header: 'Chủ thẻ',
    cell: (c) =>
      c.owner ? (
        <span className="min-w-0">
          <span className="block truncate font-medium text-main">{c.owner.fullName ?? c.owner.email}</span>
          <span className="mt-0.5 block truncate text-[13px] text-muted">{c.owner.email}</span>
        </span>
      ) : (
        <span className="text-muted">–</span>
      ),
  },
  {
    key: 'status',
    header: 'Trạng thái',
    cell: (c) => (
      <Chip tone={CARD_STATUS[c.status].tone} dot>
        {CARD_STATUS[c.status].label}
      </Chip>
    ),
  },
  { key: 'updated', header: 'Cập nhật', align: 'right', cell: (c) => <span className="text-muted tabular-nums">{formatDateTime(c.updatedAt)}</span> },
];

// ============================================================
// CardListTab - danh sách toàn bộ thẻ, bấm 1 thẻ để mở tab lịch sử lọc theo thẻ đó
// ============================================================
export function CardListTab({ onOpenHistory }: { onOpenHistory: (cardUid: string) => void }) {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(keyword);
  const list = useRfidCardList({ q, status: status === 'all' ? undefined : status, page, limit: PAGE_SIZE });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput value={keyword} onChange={(v) => (setKeyword(v), setPage(1))} placeholder="UID thẻ, tên hoặc email chủ thẻ" className="w-full sm:w-[300px]" />
        <SegmentedControl
          value={status}
          onChange={(v) => (setStatus(v), setPage(1))}
          options={[
            { value: 'all', label: 'Tất cả' },
            { value: 'active', label: 'Đang dùng' },
            { value: 'locked', label: 'Đang khoá' },
            { value: 'lost', label: 'Báo mất' },
            { value: 'inactive', label: 'Đã vô hiệu' },
          ]}
        />
      </div>
      <ErrorBanner message={list.isError ? resolveApiErrorMessage(list.error) : null} />
      <DataTable
        columns={CARD_COLUMNS}
        rows={list.data?.items ?? []}
        rowKey={(c) => c.cardUid}
        onRowClick={(c) => onOpenHistory(c.cardUid)}
        isLoading={list.isLoading}
        isFetching={list.isFetching}
        emptyText="Chưa có thẻ nào."
        minWidth={560}
      />
      <Pager page={page} limit={PAGE_SIZE} total={list.data?.total ?? 0} onChange={setPage} />
    </div>
  );
}

const HISTORY_COLUMNS: Column<RfidHistoryItem>[] = [
  { key: 'time', header: 'Thời gian', cell: (h) => <span className="whitespace-nowrap text-muted tabular-nums">{formatDateTime(h.createdAt)}</span> },
  { key: 'uid', header: 'UID thẻ', cell: (h) => <span className="font-mono font-semibold text-main">{h.cardUid}</span> },
  {
    key: 'action',
    header: 'Thao tác',
    cell: (h) => <Chip tone={HISTORY_ACTION[h.action].tone}>{HISTORY_ACTION[h.action].label}</Chip>,
  },
  { key: 'user', header: 'Tài khoản', cell: (h) => (h.user ? (h.user.fullName ?? h.user.email) : '–') },
  { key: 'actor', header: 'Người thực hiện', cell: (h) => h.actorName ?? '–' },
  {
    key: 'note',
    header: 'Ghi chú',
    cell: (h) => (
      <span className="block max-w-[220px] truncate text-muted" title={h.note ?? undefined}>
        {h.note ?? '–'}
      </span>
    ),
  },
];

// ============================================================
// HistoryTab - lịch sử gán/thu hồi/khoá/báo mất, có thể lọc theo 1 UID
// ============================================================
export function HistoryTab({ cardUid, onClearCard }: { cardUid: string; onClearCard: () => void }) {
  const [page, setPage] = useState(1);
  const history = useRfidHistory({ page, limit: PAGE_SIZE }, cardUid || undefined);

  return (
    <div className="flex flex-col gap-4">
      {cardUid && (
        <div className="flex items-center gap-2 text-sm text-body">
          Đang xem lịch sử thẻ <span className="font-mono font-semibold text-main">{cardUid}</span>
          <button type="button" onClick={onClearCard} className="text-[13px] font-medium text-brand hover:opacity-70">
            Xem tất cả thẻ
          </button>
        </div>
      )}
      <ErrorBanner message={history.isError ? resolveApiErrorMessage(history.error) : null} />
      <DataTable
        columns={HISTORY_COLUMNS}
        rows={history.data?.items ?? []}
        rowKey={(h) => h.id}
        isLoading={history.isLoading}
        isFetching={history.isFetching}
        emptyText="Chưa có lịch sử thẻ."
        minWidth={760}
      />
      <Pager page={page} limit={PAGE_SIZE} total={history.data?.total ?? 0} onChange={setPage} />
    </div>
  );
}
