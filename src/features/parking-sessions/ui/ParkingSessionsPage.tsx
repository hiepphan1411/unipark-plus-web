import { useState } from 'react';
import type { ReactNode } from 'react';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { DateRangePicker } from '@shared/ui/DateRangePicker';
import { Drawer } from '@shared/ui/Overlay';
import { Pager } from '@shared/ui/Pager';
import { SearchInput, Select } from '@shared/ui/form/fields';
import { Icon } from '@shared/ui/layout';
import { useDebouncedValue } from '@shared/hooks/use-debounced-value';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime, formatDuration, formatMoney } from '@shared/utils/format.utils';
import { lastDays, type DateRange } from '@shared/utils/date-range.utils';
import { SESSION_STATUS } from '@shared/constants/labels.constants';
import type { AdminSession, SessionStatus } from '@shared/models/admin.model';
import { useSessionDetail, useSessionList } from '../libs/use-parking-sessions';

const PAGE_SIZE = 20;
type OwnerFilter = 'all' | 'member' | 'guest';

const COLUMNS: Column<AdminSession>[] = [
  {
    key: 'plate',
    header: 'Biển số',
    cell: (s) => (
      <span className="flex items-center gap-1.5">
        <span className="font-bold tracking-wide text-main">{s.entryPlate}</span>
        {s.plateMismatch && (
          <span title={`Lúc ra nhận diện: ${s.exitPlate}`}>
            <Chip tone="danger">Lệch biển số</Chip>
          </span>
        )}
      </span>
    ),
  },
  {
    key: 'owner',
    header: 'Chủ xe',
    cell: (s) =>
      s.user ? (
        <span className="min-w-0">
          <span className="block truncate font-medium text-main">{s.user.fullName ?? s.user.email}</span>
          <span className="block truncate text-xs text-muted">{s.cardUid ? `Thẻ ${s.cardUid}` : s.user.email}</span>
        </span>
      ) : (
        <Chip tone="warning">Khách vãng lai</Chip>
      ),
  },
  { key: 'in', header: 'Giờ vào', cell: (s) => <span className="whitespace-nowrap">{formatDateTime(s.entryTime)}</span> },
  { key: 'out', header: 'Giờ ra', cell: (s) => <span className="whitespace-nowrap">{formatDateTime(s.exitTime)}</span> },
  { key: 'duration', header: 'Thời gian gửi', cell: (s) => formatDuration(s.durationMinutes) },
  { key: 'fee', header: 'Phí', align: 'right', cell: (s) => (s.feeCharged ? formatMoney(s.feeCharged) : '–') },
  {
    key: 'status',
    header: 'Trạng thái',
    cell: (s) => (
      <span className="flex items-center gap-1.5">
        <Chip tone={SESSION_STATUS[s.status].tone} dot>
          {SESSION_STATUS[s.status].label}
        </Chip>
        {s.hasImages && <Icon name="scan" size={14} className="text-muted" />}
      </span>
    ),
  },
];

// ============================================================
// ParkingSessionsPage - "Lịch sử check-in/check-out" (Admin)
// ============================================================
export function ParkingSessionsPage() {
  const [range, setRange] = useState<DateRange>(() => lastDays(7));
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<SessionStatus | ''>('');
  const [owner, setOwner] = useState<OwnerFilter>('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const q = useDebouncedValue(keyword);

  const list = useSessionList({
    ...range,
    q,
    status: status || undefined,
    owner: owner === 'all' ? undefined : owner,
    page,
    limit: PAGE_SIZE,
  });
  const reset = <T,>(setter: (v: T) => void) => (v: T) => (setter(v), setPage(1));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <DateRangePicker value={range} onChange={reset(setRange)} maxDays={366} />
        <SearchInput value={keyword} onChange={reset(setKeyword)} placeholder="Biển số, email, UID thẻ…" className="w-full sm:w-[260px]" />
        <Select value={status} onChange={(e) => reset(setStatus)(e.target.value as SessionStatus | '')} className="w-auto" aria-label="Trạng thái">
          <option value="">Mọi trạng thái</option>
          <option value="checked_in">Đang trong bãi</option>
          <option value="checked_out">Đã ra</option>
        </Select>
        <SegmentedControl
          value={owner}
          onChange={reset(setOwner)}
          options={[
            { value: 'all', label: 'Tất cả' },
            { value: 'member', label: 'SV/GV' },
            { value: 'guest', label: 'Vãng lai' },
          ]}
        />
      </div>

      <ErrorBanner message={list.isError ? resolveApiErrorMessage(list.error) : null} />
      <DataTable
        columns={COLUMNS}
        rows={list.data?.items ?? []}
        rowKey={(s) => s.id}
        onRowClick={(s) => setSelectedId(s.id)}
        isLoading={list.isLoading}
        isFetching={list.isFetching}
        emptyText="Không có lượt gửi xe nào trong khoảng thời gian / bộ lọc này."
        minWidth={920}
      />
      <Pager page={page} limit={PAGE_SIZE} total={list.data?.total ?? 0} onChange={setPage} />

      <SessionDrawer id={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}

function Photo({ src, label, plate }: { src: string | null; label: string; plate: string | null }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex items-center justify-between text-xs">
        <span className="font-semibold text-main">{label}</span>
        <span className="font-mono text-muted">{plate ?? '–'}</span>
      </figcaption>
      {src ? (
        <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-subtle bg-page">
          <img src={src} alt={`Ảnh ${label.toLowerCase()}`} className="aspect-video w-full object-contain" />
        </a>
      ) : (
        <div className="grid aspect-video place-items-center rounded-xl border border-dashed border-strong text-xs text-muted">
          Không có ảnh
        </div>
      )}
    </figure>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 py-2 text-sm">
      <span className="w-36 shrink-0 text-muted">{label}</span>
      <span className="min-w-0 flex-1 text-main">{children}</span>
    </div>
  );
}

function SessionDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: s, isLoading, isError, error } = useSessionDetail(id);
  return (
    <Drawer open={id !== null} onClose={onClose} title={s ? `Phiên gửi xe ${s.entryPlate}` : 'Phiên gửi xe'} subtitle={s ? formatDateTime(s.entryTime) : undefined} width="lg">
      {isLoading && <p className="text-sm text-muted">Đang tải ảnh và chi tiết…</p>}
      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : null} />
      {s && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            <Chip tone={SESSION_STATUS[s.status].tone} dot>
              {SESSION_STATUS[s.status].label}
            </Chip>
            {s.plateMismatch && <Chip tone="danger">Biển số lúc ra khác lúc vào - cần kiểm tra</Chip>}
            {!s.user && <Chip tone="warning">Khách vãng lai</Chip>}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Photo src={s.entryImage} label="Lúc vào" plate={s.entryPlate} />
            <Photo src={s.exitImage} label="Lúc ra" plate={s.exitPlate} />
          </div>
          <div className="flex flex-col divide-y divide-subtle">
            <Row label="Chủ xe">{s.user ? `${s.user.fullName ?? ''} · ${s.user.email}` : 'Khách vãng lai'}</Row>
            <Row label="Xe đăng ký">{s.vehiclePlate ?? '–'}</Row>
            <Row label="Thẻ RFID">{s.cardUid ?? '–'}</Row>
            <Row label="Giờ vào">{formatDateTime(s.entryTime)}</Row>
            <Row label="Xác nhận vào">{formatDateTime(s.entryConfirmedAt)}</Row>
            <Row label="Giờ ra">{formatDateTime(s.exitTime)}</Row>
            <Row label="Thời gian gửi">{formatDuration(s.durationMinutes)}</Row>
            <Row label="Gói áp dụng">{s.packageName ?? 'Không (tính phí theo lượt)'}</Row>
            <Row label="Phí đã thu">{s.feeCharged ? formatMoney(s.feeCharged) : '–'}</Row>
          </div>
        </div>
      )}
    </Drawer>
  );
}
