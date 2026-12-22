import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import type { ChipTone } from '@shared/ui/Chip';
import type { CameraScanResult, CameraScanStatus } from '@shared/models/admin.model';

const STATUS: Record<CameraScanStatus, { label: string; tone: ChipTone }> = {
  UPDATED: { label: 'Đã cập nhật', tone: 'success' },
  UNCHANGED: { label: 'IP không đổi', tone: 'neutral' },
  NOT_FOUND: { label: 'Không thấy', tone: 'warning' },
};

interface CameraScanPanelProps {
  result: CameraScanResult | null;
  error: string | null;
  isScanning: boolean;
  blocked: boolean;
  onScan: () => void;
}

// Hotspot cấp IP mới mỗi lần bật: quét theo tên thiết bị rồi để backend tự thay IP trong URL
export function CameraScanPanel({ result, error, isScanning, blocked, onScan }: CameraScanPanelProps) {
  const assigned = new Set(result?.cameras.map((c) => c.deviceName.toLowerCase()));
  const unassigned = result?.devices.filter((d) => !assigned.has(d.name.toLowerCase())) ?? [];

  return (
    <div className="flex flex-col gap-2">
      <Button variant="secondary" onClick={onScan} isLoading={isScanning} disabled={isScanning || blocked} fullWidth>
        {isScanning ? 'Đang quét…' : 'Quét IP theo tên thiết bị'}
      </Button>
      {blocked && <p className="px-1 text-[13px] text-muted">Lưu hoặc hoàn tác thay đổi trước khi quét.</p>}
      <ErrorBanner message={error} />
      {result && !error && !isScanning && (
        <div className="flex flex-col gap-2.5 rounded-[20px] bg-surface px-4 py-3 shadow-card" aria-live="polite">
          {result.cameras.length === 0 && (
            <p className="text-[13px] text-muted">Chưa camera nào khai tên thiết bị. Chọn camera, nhập tên rồi quét lại.</p>
          )}
          {result.cameras.map((c) => (
            <div key={c.cameraId} className="flex items-center gap-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold text-main">{c.cameraCode}</span>
                <span className="block truncate text-[12.5px] text-muted">{c.ip ?? `${c.deviceName}, giữ IP cũ`}</span>
              </span>
              <Chip tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Chip>
            </div>
          ))}
          {unassigned.length > 0 && (
            <div className="border-t border-subtle pt-2.5">
              <p className="text-[12.5px] text-muted">Thiết bị chưa gán camera</p>
              {unassigned.map((d) => (
                <p key={d.name} className="flex gap-2 text-[12.5px] text-body">
                  <span className="min-w-0 flex-1 truncate font-mono">{d.name}</span>
                  <span className="tabular-nums">{d.ip}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
