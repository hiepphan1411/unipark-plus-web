import { useMemo, useState } from 'react';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { StatTile } from '@shared/ui/Group';
import { Pager } from '@shared/ui/Pager';
import { PlateTag } from '@shared/ui/PlateTag';
import { Panel } from '@shared/ui/layout';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime } from '@shared/utils/format.utils';
import type { ParkingStats, ParkingViolation, ParkingViolationStatus } from '@shared/models/parking-monitor.model';
import { VIOLATION_REASON, VIOLATION_STATUS } from '../libs/parking-monitor.labels';
import { useParkingStats, useParkingViolations } from '../libs/use-parking-monitor';
import { ViolationDrawer } from './ViolationDrawer';

type StatusFilter = 'ALL' | ParkingViolationStatus;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'WARNED', label: 'Đang cảnh báo' },
  { value: 'PENDING_REVIEW', label: 'Chờ xác định' },
  { value: 'PENALIZED', label: 'Đã trừ điểm' },
  { value: 'RESOLVED_BY_USER', label: 'Đã tự chỉnh' },
];

const LIMIT = 20;
const HOURS = Array.from({ length: 24 }, (_, h) => h);

const COLUMNS: Column<ParkingViolation>[] = [
  { key: 'time', header: 'Phát hiện', cell: (v) => <span className="tabular-nums">{formatDateTime(v.detectedAt)}</span> },
  {
    key: 'where',
    header: 'Vị trí',
    cell: (v) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-main">{v.zoneName}</span>
        <span className="truncate text-[13px] text-muted">{v.cellLabel ?? v.areaName}</span>
      </span>
    ),
  },
  { key: 'plate', header: 'Biển số', cell: (v) => (v.plateText ? <PlateTag plate={v.plateText} size="sm" /> : <span className="text-muted">–</span>) },
  { key: 'user', header: 'Người dùng', cell: (v) => v.userName ?? (v.userId ? `#${v.userId}` : <span className="text-muted">Chưa rõ</span>) },
  {
    key: 'reason',
    header: 'Lỗi',
    cell: (v) => (
      <span className="flex flex-col">
        <span>{v.reason ? VIOLATION_REASON[v.reason] : '–'}</span>
        {v.detected && <span className="text-[13px] text-muted tabular-nums">{v.detected.dTheta.toFixed(0)}°, PDI {v.detected.pdi.toFixed(2)}</span>}
      </span>
    ),
  },
  {
    key: 'points',
    header: 'Mức',
    align: 'right',
    cell: (v) => (v.level ? <span className="font-semibold tabular-nums">{v.level}{v.points ? ` (${v.points})` : ''}</span> : '–'),
  },
  { key: 'status', header: 'Trạng thái', cell: (v) => <Chip tone={VIOLATION_STATUS[v.status].tone}>{VIOLATION_STATUS[v.status].label}</Chip> },
];

function Heatmap({ stats }: { stats: ParkingStats }) {
  const zones = useMemo(() => {
    const map = new Map<string, { name: string; hours: number[] }>();
    for (const h of stats.heatmap) {
      const z = map.get(h.zoneId) ?? { name: h.zoneName, hours: new Array<number>(24).fill(0) };
      z.hours[h.hour] += h.count;
      map.set(h.zoneId, z);
    }
    return [...map.values()];
  }, [stats]);
  const max = Math.max(1, ...zones.flatMap((z) => z.hours));
  if (zones.length === 0) return <p className="text-[14px] text-muted">Chưa có vi phạm trong khoảng thời gian này.</p>;

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-[640px] flex-col gap-1">
        {zones.map((z) => (
          <div key={z.name} className="flex items-center gap-2">
            <span className="w-28 shrink-0 truncate text-[12.5px] text-muted">{z.name}</span>
            <div className="grid flex-1 grid-cols-24 gap-[3px]">
              {z.hours.map((count, hour) => (
                <span
                  key={hour}
                  title={`${hour}h: ${count} vi phạm`}
                  className="h-5 rounded-[4px] bg-danger"
                  // Độ đậm theo số vi phạm - giá trị động
                  style={{ opacity: count === 0 ? 0.07 : 0.2 + (0.8 * count) / max }}
                />
              ))}
            </div>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <span className="w-28 shrink-0" />
          <div className="grid flex-1 grid-cols-24 gap-[3px] text-center text-[10.5px] text-muted tabular-nums">
            {HOURS.map((h) => (
              <span key={h}>{h % 3 === 0 ? h : ''}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ParkingViolationsPage - "Vi phạm đậu xe" (Bảo vệ/Admin): thống kê 7 ngày, heatmap vùng × giờ,
// danh sách lọc theo trạng thái, mở chi tiết để xác định chủ xe hoặc bỏ qua
// ============================================================
export function ParkingViolationsPage() {
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isLoading, isFetching, isError, error } = useParkingViolations({
    status: status === 'ALL' ? undefined : status,
    page,
    limit: LIMIT,
  });
  const { data: stats } = useParkingStats();
  const count = (s: ParkingViolationStatus) => stats?.byStatus.find((r) => r.status === s)?.count ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Vi phạm 7 ngày" value={stats?.total ?? '–'} />
        <StatTile label="Tự chỉnh trong ân hạn" value={stats ? `${Math.round(stats.selfResolvedRate * 100)}%` : '–'} tone="success" />
        <StatTile label="Đã trừ điểm" value={count('PENALIZED')} tone="danger" />
        <StatTile label="Chờ xác định chủ xe" value={count('PENDING_REVIEW')} />
      </div>

      {stats && (
        <Panel title="Vi phạm theo vùng và giờ trong ngày" subtitle="Ô càng đậm càng nhiều vi phạm - gợi ý vùng nên nới ô hoặc kẻ lại vạch.">
          <Heatmap stats={stats} />
        </Panel>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl value={status} options={FILTERS} onChange={(v) => (setStatus(v), setPage(1))} />
      </div>
      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : null} />
      <DataTable
        columns={COLUMNS}
        rows={data?.items ?? []}
        rowKey={(v) => v.id}
        onRowClick={(v) => setOpenId(v.id)}
        isLoading={isLoading}
        isFetching={isFetching}
        emptyText="Chưa có vi phạm đậu xe nào."
        minWidth={900}
      />
      <Pager page={page} limit={LIMIT} total={data?.total ?? 0} onChange={setPage} />

      <ViolationDrawer violationId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
