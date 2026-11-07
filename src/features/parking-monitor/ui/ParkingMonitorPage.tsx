import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { StatTile } from '@shared/ui/Group';
import { EmptyState } from '@shared/ui/List';
import { Panel } from '@shared/ui/layout';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { ZoneSnapshot } from '@shared/models/parking-monitor.model';
import { useParkingMatrix, useZoneSnapshot } from '../libs/use-parking-monitor';
import { CellLegend, ZoneMatrix } from './ZoneMatrix';
import { ViolationDrawer } from './ViolationDrawer';

const ago = (iso: string) => {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return seconds < 60 ? `${seconds} giây trước` : `${Math.round(seconds / 60)} phút trước`;
};

const VEHICLE_STATE: Record<string, string> = {
  ARRIVING: 'Đang vào chỗ',
  PARKED_OK: 'Đậu đúng',
  SUSPECTED: 'Nghi lệch',
  CONFIRMED: 'Đang cảnh báo',
  CLOSED: 'Đã xử lý',
};

function ZoneLive({ zoneId, onOpenViolation }: { zoneId: string; onOpenViolation: (id: string) => void }) {
  const { data: snapshot, error } = useZoneSnapshot(zoneId);
  const [view, setView] = useState<'overlay' | 'birdseye'>('overlay');
  const image = snapshot ? (view === 'overlay' ? snapshot.overlayImage : snapshot.birdseyeImage) : null;

  return (
    <Panel
      title={snapshot ? `${snapshot.zoneName}` : 'Hình ảnh vùng'}
      subtitle={snapshot ? `Phân tích ${ago(snapshot.analyzedAt)}, ${snapshot.processingMs} ms, ${snapshot.detector === 'background' ? 'trừ nền' : snapshot.detector === 'yolo' ? 'YOLO-seg' : 'chưa tách được xe'}` : undefined}
      aside={
        <SegmentedControl
          size="sm"
          value={view}
          options={[
            { value: 'overlay', label: 'Camera' },
            { value: 'birdseye', label: 'Nhìn từ trên' },
          ]}
          onChange={setView}
        />
      }
    >
      <ErrorBanner message={error ? resolveApiErrorMessage(error) : null} />
      {image ? (
        <img src={image} alt="Ảnh phân tích" className="w-full rounded-[18px] bg-black object-contain" />
      ) : (
        <div className="grid aspect-[4/3] place-items-center rounded-[18px] bg-accent text-[13px] text-muted">Chưa có ảnh phân tích</div>
      )}
      {snapshot && snapshot.vehicles.length > 0 && (
        <ul className="mt-4 flex flex-col divide-y divide-subtle">
          {snapshot.vehicles.map((v) => {
            const cell = snapshot.cells.find((c) => c.index === v.cellIndex);
            return (
              <li key={v.trackId} className="flex items-center gap-3 py-2.5 text-[14px]">
                <span className="w-24 shrink-0 font-medium text-main">{cell ? `Hàng ${cell.row + 1}, ô ${cell.col + 1}` : 'Ngoài lưới'}</span>
                <span className="min-w-0 flex-1 truncate text-muted">
                  {VEHICLE_STATE[v.state] ?? v.state}, đứng yên {v.stationarySeconds}s{!v.reliable && ', đo chưa chắc'}
                </span>
                <span className={clsx('font-semibold tabular-nums', v.level >= 2 ? 'text-danger' : v.level === 1 ? 'text-warning' : 'text-success')}>
                  {v.dTheta !== null ? `${v.dTheta.toFixed(0)}°` : '–'}
                </span>
                <span className="w-16 text-right text-[13px] text-muted tabular-nums">PDI {v.pdi.toFixed(2)}</span>
                {v.violationId && (
                  <button type="button" onClick={() => onOpenViolation(v.violationId!)} className="text-[13px] font-semibold text-brand hover:underline">
                    Chi tiết
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function ZoneCard({
  snapshot,
  selected,
  onSelect,
  onOpenViolation,
}: {
  snapshot: ZoneSnapshot;
  selected: boolean;
  onSelect: () => void;
  onOpenViolation: (id: string) => void;
}) {
  const warned = snapshot.cells.filter((c) => c.state === 'WARNED' || c.state === 'PENDING_REVIEW').length;
  return (
    <section
      onClick={onSelect}
      className={clsx(
        'flex cursor-pointer flex-col gap-3 rounded-card border-2 bg-surface p-5 shadow-card transition-colors',
        selected ? 'border-brand' : 'border-transparent hover:border-subtle',
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[17px] font-semibold tracking-[-.022em] text-main">{snapshot.zoneName}</h2>
          <p className="text-[13px] text-muted">
            {snapshot.areaName}, {snapshot.rows}×{snapshot.cols} ô, cập nhật {ago(snapshot.analyzedAt)}
          </p>
        </div>
        <Chip tone={snapshot.cameraOnline ? 'success' : 'danger'} dot>
          {snapshot.cameraOnline ? 'Camera trực tuyến' : 'Mất camera'}
        </Chip>
        {snapshot.paused && <Chip tone="warning">Tạm dừng trừ điểm</Chip>}
        {warned > 0 && <Chip tone="warning">{warned} xe đang cảnh báo</Chip>}
      </header>
      {snapshot.alerts.map((a) => (
        <p key={a.type} className="rounded-2xl bg-warning/12 px-4 py-2.5 text-[13.5px] font-medium text-warning">
          {a.message}
        </p>
      ))}
      <ZoneMatrix snapshot={snapshot} onCellClick={onOpenViolation} />
    </section>
  );
}

// ============================================================
// ParkingMonitorPage - "Giám sát đậu xe" (Bảo vệ/Admin): ma trận ô từng vùng cập nhật realtime,
// ảnh camera đã vẽ kết quả, cảnh báo camera xê dịch / mất kết nối
// ============================================================
export function ParkingMonitorPage() {
  const { data: zones = [], isLoading, isError, error, isConnected, alerts } = useParkingMatrix();
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [violationId, setViolationId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedZone && zones.length > 0) setSelectedZone(zones[0].zoneId);
  }, [zones, selectedZone]);

  const free = zones.reduce((sum, z) => sum + z.freeCells, 0);
  const lost = zones.reduce((sum, z) => sum + z.lostCells, 0);
  const warned = zones.reduce((sum, z) => sum + z.cells.filter((c) => c.state === 'WARNED').length, 0);
  const pending = zones.reduce((sum, z) => sum + z.cells.filter((c) => c.state === 'PENDING_REVIEW').length, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Chỗ trống" value={free} tone="success" />
        <StatTile label="Ô mất do đậu lệch" value={lost} tone={lost > 0 ? 'danger' : undefined} />
        <StatTile label="Đang cảnh báo" value={warned} />
        <StatTile label="Chờ xác định chủ xe" value={pending} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Chip tone={isConnected ? 'success' : 'neutral'} dot>
          {isConnected ? 'Đang nhận realtime' : 'Chưa kết nối realtime'}
        </Chip>
        <CellLegend />
      </div>

      {alerts.length > 0 && (
        <Panel title="Cảnh báo thiết bị">
          <ul className="flex flex-col gap-1.5 text-[14px]">
            {alerts.map((a) => (
              <li key={`${a.zoneId}-${a.at}`} className="flex gap-2">
                <span className="font-semibold text-main">{a.zoneName}:</span>
                <span className="text-body">{a.message}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : null} />
      {isLoading && <p className="px-1 text-[14px] text-muted">Đang tải…</p>}
      {!isLoading && zones.length === 0 && (
        <Panel>
          <EmptyState
            title="Chưa có vùng nào đang giám sát"
            description="Admin vào Cấu hình vùng giám sát để thêm nhà xe, vùng và hiệu chỉnh camera. Vùng hiện ở đây sau lần phân tích đầu tiên."
          />
        </Panel>
      )}

      {zones.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            {zones.map((z) => (
              <ZoneCard
                key={z.zoneId}
                snapshot={z}
                selected={z.zoneId === selectedZone}
                onSelect={() => setSelectedZone(z.zoneId)}
                onOpenViolation={setViolationId}
              />
            ))}
          </div>
          <div className="min-w-0">{selectedZone && <ZoneLive zoneId={selectedZone} onOpenViolation={setViolationId} />}</div>
        </div>
      )}

      <ViolationDrawer violationId={violationId} onClose={() => setViolationId(null)} />
    </div>
  );
}
