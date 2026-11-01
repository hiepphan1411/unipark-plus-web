import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import { EmptyState } from '@shared/ui/List';
import { Icon, Panel } from '@shared/ui/layout';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { ParkingArea } from '@shared/models/parking-monitor.model';
import { useMonitorZones, useParkingAreas } from '../libs/use-parking-monitor';
import { AreaModal } from './AreaModal';
import { ZoneEditor } from './ZoneEditor';

type Selection = { kind: 'zone'; id: string } | { kind: 'new'; areaId: string } | null;

// ============================================================
// ParkingZonesPage - "Vùng giám sát" (Admin): nhà xe → vùng (1 ESP32-CAM, lưới R×C ô ảo) →
// hiệu chỉnh 4 góc, ngưỡng, ảnh nền, phân tích thử
// ============================================================
export function ParkingZonesPage() {
  const areasQuery = useParkingAreas();
  const zonesQuery = useMonitorZones();
  const areas = areasQuery.data ?? [];
  const zones = zonesQuery.data ?? [];
  const [selection, setSelection] = useState<Selection>(null);
  const [areaModal, setAreaModal] = useState<{ area: ParkingArea | null } | null>(null);

  const firstZoneId = zonesQuery.data?.[0]?.id;
  useEffect(() => {
    if (selection === null && firstZoneId) setSelection({ kind: 'zone', id: firstZoneId });
  }, [firstZoneId, selection]);

  const selectedZone = selection?.kind === 'zone' ? (zones.find((z) => z.id === selection.id) ?? null) : null;
  const error = areasQuery.error ?? zonesQuery.error;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,290px)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <Button leftIcon={<Icon name="plus" size={16} />} onClick={() => setAreaModal({ area: null })} fullWidth>
          Thêm nhà xe
        </Button>
        <ErrorBanner message={error ? resolveApiErrorMessage(error) : null} />
        {areas.map((area) => (
          <section key={area.id} className="flex flex-col gap-1.5 rounded-[22px] bg-surface p-3 shadow-card">
            <header className="flex items-center gap-2 px-1">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-main">{area.name}</p>
                <p className="text-[12.5px] text-muted">
                  {area.code}, {area.zoneCount} vùng{!area.isActive && ', đang tắt'}
                </p>
              </div>
              <button type="button" onClick={() => setAreaModal({ area })} className="rounded-full px-2.5 py-1 text-[13px] font-semibold text-brand hover:bg-brand-soft">
                Sửa
              </button>
            </header>
            {zones
              .filter((z) => z.areaId === area.id)
              .map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelection({ kind: 'zone', id: z.id })}
                  className={clsx(
                    'flex flex-col gap-1 rounded-[16px] border-2 px-3 py-2 text-left transition-colors',
                    selection?.kind === 'zone' && selection.id === z.id ? 'border-brand bg-brand-soft/40' : 'border-transparent hover:bg-accent',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium text-main">{z.name}</span>
                    {!z.isActive ? <Chip>Tắt</Chip> : !z.calibratedAt ? <Chip tone="warning">Chưa hiệu chỉnh</Chip> : z.hasDriftSuggestion ? <Chip tone="warning">Xê dịch</Chip> : <Chip tone="success">Đang giám sát</Chip>}
                  </span>
                  <span className="text-[12.5px] text-muted">
                    {z.code}, {z.grid.rows}×{z.grid.cols} ô, {z.cameraCode ?? 'chưa gắn camera'}
                  </span>
                </button>
              ))}
            <button
              type="button"
              onClick={() => setSelection({ kind: 'new', areaId: area.id })}
              className="flex items-center gap-1.5 rounded-[14px] px-3 py-2 text-[13.5px] font-semibold text-brand hover:bg-brand-soft"
            >
              <Icon name="plus" size={14} />
              Thêm vùng
            </button>
          </section>
        ))}
      </div>

      {selection && areas.length > 0 ? (
        <ZoneEditor
          key={selection.kind === 'zone' ? `${selection.id}-${selectedZone?.calibratedAt ?? ''}` : `new-${selection.areaId}`}
          zone={selectedZone}
          areas={areas}
          defaultAreaId={selection.kind === 'new' ? selection.areaId : (selectedZone?.areaId ?? areas[0].id)}
          onSaved={(zone) => setSelection({ kind: 'zone', id: zone.id })}
          onDeleted={() => setSelection(null)}
        />
      ) : (
        !areasQuery.isLoading && (
          <Panel>
            <EmptyState
              title={areas.length === 0 ? 'Chưa có nhà xe nào' : 'Chọn một vùng để cấu hình'}
              description={areas.length === 0 ? 'Thêm nhà xe trước, sau đó thêm vùng giám sát (vd lưới 2×15 ô) và gắn ESP32-CAM.' : undefined}
            />
          </Panel>
        )
      )}

      <AreaModal open={!!areaModal} area={areaModal?.area ?? null} onClose={() => setAreaModal(null)} />
    </div>
  );
}
