import { useState } from 'react';
import { clsx } from 'clsx';
import { useTranslation } from '@shared/config/i18n';
import { Icon, Panel } from '@shared/ui/layout';
import { DEMO_SLOTS, DEMO_CAMERAS } from '../libs/parking-monitor.demo';
import type { ParkingSlot } from '../libs/parking-monitor.demo';

// ============================================================
// ParkingMonitorPage — Giám sát bãi xe live view
//
// Layout 70/30: camera grid + sơ đồ bãi xe.
// ============================================================
export function ParkingMonitorPage() {
  const { t } = useTranslation();
  const [selectedSlot, setSelectedSlot] = useState<ParkingSlot | null>(null);

  const occupied = DEMO_SLOTS.filter((s) => s.status === 'occupied').length;
  const violations = DEMO_SLOTS.filter((s) => s.status === 'violation').length;
  const empty = DEMO_SLOTS.filter((s) => s.status === 'empty').length;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Camera grid 2×2 */}
        <Panel title={t('guard.monitor.cameraFeed')} icon="camera">
          <div className="grid grid-cols-2 gap-3">
            {DEMO_CAMERAS.map((cam) => (
              <div
                key={cam.id}
                className="relative flex aspect-video flex-col items-center justify-center
                           overflow-hidden rounded-xl border border-subtle bg-ink/5"
              >
                {/* Placeholder camera feed */}
                <Icon name="camera" size={32} className="text-muted/40" />
                <span className="mt-2 text-xs text-muted">{cam.label}</span>
                {/* Badge trạng thái */}
                <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] font-semibold text-on-ink backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-success animate-status-pulse" />
                  Live
                </span>
              </div>
            ))}
          </div>
        </Panel>

        {/* Sơ đồ bãi xe */}
        <div className="flex flex-col gap-4">
          <Panel title={t('guard.monitor.lotMap')} icon="layers">
            <div className="grid grid-cols-8 gap-1">
              {DEMO_SLOTS.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setSelectedSlot(slot)}
                  title={`${slot.id} — ${t(`guard.monitor.slot${slot.status.charAt(0).toUpperCase() + slot.status.slice(1)}` as 'guard.monitor.slotEmpty')}`}
                  className={clsx(
                    'flex h-8 items-center justify-center rounded-md text-[9px] font-bold',
                    'transition-all duration-200 ease-expo hover:scale-110',
                    slot.status === 'empty' && 'border border-subtle bg-success/15 text-success',
                    slot.status === 'occupied' && 'bg-danger/15 text-danger',
                    slot.status === 'violation' && 'bg-warning/20 text-warning ring-1 ring-warning/40',
                    selectedSlot?.id === slot.id && 'ring-2 ring-brand scale-110',
                  )}
                >
                  {slot.col}
                </button>
              ))}
            </div>
            {/* Chú thích */}
            <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-muted">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-success/30" />
                {t('guard.monitor.slotEmpty')} ({empty})
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-danger/30" />
                {t('guard.monitor.slotOccupied')} ({occupied})
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-warning/30" />
                {t('guard.monitor.slotViolation')} ({violations})
              </span>
            </div>
          </Panel>

          {/* Popup thông tin phiên gửi */}
          {selectedSlot && (
            <Panel
              title={t('guard.monitor.sessionInfo')}
              icon="car"
              aside={
                <button
                  type="button"
                  onClick={() => setSelectedSlot(null)}
                  className="text-xs text-muted hover:text-main"
                >
                  <Icon name="close" size={14} strokeWidth={2} />
                </button>
              }
            >
              <div className="flex flex-col gap-2 text-sm animate-fade-in-up">
                <InfoLine label={t('guard.violation.slot')} value={selectedSlot.id} />
                <InfoLine
                  label={t('common.status')}
                  value={t(`guard.monitor.slot${selectedSlot.status.charAt(0).toUpperCase() + selectedSlot.status.slice(1)}` as 'guard.monitor.slotEmpty')}
                />
                {selectedSlot.plate && (
                  <InfoLine label={t('guard.dashboard.plate')} value={selectedSlot.plate} mono />
                )}
                {selectedSlot.entryTime && (
                  <InfoLine label={t('guard.guest.entryTime')} value={selectedSlot.entryTime} />
                )}
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoLine({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-subtle/50 py-1.5 last:border-0">
      <span className="text-xs text-muted">{label}</span>
      <span className={clsx('text-xs font-semibold text-main', mono && 'font-mono')}>{value}</span>
    </div>
  );
}
