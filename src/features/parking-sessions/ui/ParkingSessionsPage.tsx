import { useState } from 'react';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { DateRangePicker } from '@shared/ui/DateRangePicker';
import { Drawer } from '@shared/ui/Overlay';
import { Group, InfoRow, Section } from '@shared/ui/Group';
import { PlateTag } from '@shared/ui/PlateTag';
import { Spinner } from '@shared/ui/LoadingSpinner';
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
      <span className="flex items-center gap-2">
        <PlateTag plate={s.entryPlate} />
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
          <span className="mt-0.5 block truncate text-[13px] text-muted">{s.cardUid ? `Thẻ ${s.cardUid}` : s.user.email}</span>
        </span>
      ) : (
        <Chip tone="warning">Khách vãng lai</Chip>
      ),
  },
  { key: 'in', header: 'Giờ vào', cell: (s) => <span className="whitespace-nowrap tabular-nums">{formatDateTime(s.entryTime)}</span> },
  {
    key: 'out',
    header: 'Giờ ra',
    cell: (s) => <span className="whitespace-nowrap text-body tabular-nums">{s.exitTime ? formatDateTime(s.exitTime) : '–'}</span>,
  },
  { key: 'duration', header: 'Thời gian gửi', cell: (s) => formatDuration(s.durationMinutes) },
  {
    key: 'fee',
    header: 'Phí',
    align: 'right',
    cell: (s) => <span className="font-medium tabular-nums">{s.feeCharged ? formatMoney(s.feeCharged) : '–'}</span>,
  },
  {
    key: 'status',
    header: 'Trạng thái',
    cell: (s) => (
      <span className="flex items-center gap-1.5">
        <Chip tone={SESSION_STATUS[s.status].tone} dot>
          {SESSION_STATUS[s.status].label}
        </Chip>
        {s.hasImages && (
          <span title="Có ảnh chụp lúc vào/ra">
            <Icon name="image" size={16} className="text-faint" />
          </span>
        )}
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
      <figcaption className="flex items-center justify-between gap-2 px-1">
        <span className="text-[13px] font-medium text-muted">{label}</span>
        {plate ? <PlateTag plate={plate} size="sm" /> : <span className="text-[13px] text-muted">–</span>}
      </figcaption>
      {src ? (
        <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-[18px] bg-black">
          <img src={src} alt={`Ảnh ${label.toLowerCase()}`} className="aspect-video w-full object-contain" />
        </a>
      ) : (
        <div className="grid aspect-video place-items-center rounded-[18px] bg-surface text-[13px] text-muted">
          <span className="flex flex-col items-center gap-1.5">
            <Icon name="image" size={24} className="text-faint" />
            Không có ảnh
          </span>
        </div>
      )}
    </figure>
  );
}

function SessionDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: s, isLoading, isError, error } = useSessionDetail(id);
  return (
    <Drawer open={id !== null} onClose={onClose} title={s ? `Phiên gửi xe ${s.entryPlate}` : 'Phiên gửi xe'} subtitle={s ? formatDateTime(s.entryTime) : undefined} width="lg">
      {isLoading && (
        <div className="flex flex-col items-center gap-2 py-12 text-[13px] text-muted">
          <Spinner size={22} />
          Đang tải ảnh và chi tiết…
        </div>
      )}
      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : null} />
      {s && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap gap-2 px-1">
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
          <Section title="Chủ xe">
            <Group>
              <InfoRow label="Chủ xe" value={s.user ? (s.user.fullName ?? s.user.email) : 'Khách vãng lai'} />
              {s.user?.fullName && <InfoRow label="Email" value={s.user.email} />}
              <InfoRow label="Xe đăng ký" value={s.vehiclePlate ?? '–'} />
              <InfoRow label="Thẻ RFID" value={s.cardUid ?? '–'} valueClassName="font-mono text-[14px]" />
            </Group>
          </Section>
          <Section title="Thời gian và phí">
            <Group>
              <InfoRow label="Giờ vào" value={formatDateTime(s.entryTime)} valueClassName="tabular-nums" />
              <InfoRow label="Xác nhận vào" value={formatDateTime(s.entryConfirmedAt)} valueClassName="tabular-nums" />
              <InfoRow label="Giờ ra" value={s.exitTime ? formatDateTime(s.exitTime) : '–'} valueClassName="tabular-nums" />
              <InfoRow label="Thời gian gửi" value={formatDuration(s.durationMinutes)} />
              <InfoRow label="Gói áp dụng" value={s.packageName ?? 'Không (tính phí theo lượt)'} />
              <InfoRow
                label="Phí đã thu"
                value={s.feeCharged ? formatMoney(s.feeCharged) : '–'}
                valueClassName="font-semibold text-main tabular-nums"
              />
            </Group>
          </Section>
        </div>
      )}
    </Drawer>
  );
}
