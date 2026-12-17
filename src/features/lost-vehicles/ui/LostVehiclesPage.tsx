import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { Button } from '@shared/ui/Button';
import { PlateTag } from '@shared/ui/PlateTag';
import { formatDateTime } from '@shared/utils/format.utils';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import {
  OPEN_LOST_STATUSES,
  type LostVehicleReport,
} from '@shared/models/lost-vehicle.model';
import { useLostVehicleList } from '../libs/use-lost-vehicles';
import { LOST_STATUS_TONE } from '../libs/lost-status';
import { LostReportDrawer } from './LostReportDrawer';
import { CreateLostReportModal } from './CreateLostReportModal';

type Filter = 'open' | 'closed' | 'all';

const COLUMNS: Column<LostVehicleReport>[] = [
  {
    key: 'code',
    header: 'Mã',
    cell: (r) => <span className="font-semibold text-main tabular-nums">{r.code}</span>,
  },
  { key: 'plate', header: 'Biển số', cell: (r) => <PlateTag plate={r.plate} /> },
  {
    key: 'status',
    header: 'Trạng thái',
    cell: (r) => (
      <span className="flex flex-wrap items-center gap-1.5">
        <Chip tone={LOST_STATUS_TONE[r.status]} dot>
          {r.statusLabel}
        </Chip>
        {r.holdActive && <Chip tone="danger">Đang giữ xe</Chip>}
      </span>
    ),
  },
  {
    key: 'where',
    header: 'Xe lúc báo',
    cell: (r) => <span className="text-body">{r.sessionStateLabel}</span>,
  },
  {
    key: 'reporter',
    header: 'Người báo',
    cell: (r) => (
      <span className="min-w-0">
        <span className="block truncate font-medium text-main">{r.reporterName ?? '–'}</span>
        <span className="mt-0.5 block truncate text-[13px] text-muted">
          {r.reporterPhone ?? ''}
          {r.reporterPhone ? ', ' : ''}
          {r.reportedViaApp ? 'báo qua app' : 'lập tại chốt'}
        </span>
      </span>
    ),
  },
  { key: 'assignee', header: 'Người xử lý', cell: (r) => r.assignedName ?? '–' },
  {
    key: 'at',
    header: 'Lúc báo',
    cell: (r) => <span className="whitespace-nowrap tabular-nums">{formatDateTime(r.createdAt)}</span>,
  },
];

export function LostVehiclesPage() {
  const [filter, setFilter] = useState<Filter>('open');
  const [creating, setCreating] = useState(false);
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('report');
  const list = useLostVehicleList();

  const rows = useMemo(() => {
    const all = list.data ?? [];
    if (filter === 'all') return all;
    const open = (r: LostVehicleReport) => OPEN_LOST_STATUSES.includes(r.status);
    return all.filter((r) => (filter === 'open' ? open(r) : !open(r)));
  }, [list.data, filter]);

  const select = (id: string | null) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set('report', id);
      else next.delete('report');
      return next;
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <SegmentedControl
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'open', label: 'Đang xử lý' },
            { value: 'closed', label: 'Đã kết thúc' },
            { value: 'all', label: 'Tất cả' },
          ]}
        />
        <Button type="button" id="lost-vehicle-create-btn" onClick={() => setCreating(true)}>
          Lập báo mất tại chốt
        </Button>
      </div>

      <ErrorBanner message={list.isError ? resolveApiErrorMessage(list.error) : null} />
      <DataTable
        columns={COLUMNS}
        rows={rows}
        rowKey={(r) => r.id}
        onRowClick={(r) => select(r.id)}
        isLoading={list.isLoading}
        isFetching={list.isFetching}
        emptyText={filter === 'open' ? 'Không có vụ báo mất xe nào đang xử lý.' : 'Chưa có vụ báo mất xe nào.'}
        minWidth={920}
      />

      <LostReportDrawer id={selectedId} onClose={() => select(null)} />
      <CreateLostReportModal open={creating} onClose={() => setCreating(false)} onCreated={(id) => select(id)} />
    </div>
  );
}
