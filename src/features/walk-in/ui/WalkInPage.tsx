import { Link } from 'react-router-dom';
import { clsx } from 'clsx';
import { Switch } from '@shared/ui/Switch';
import { FocusModeButton } from '@shared/ui/MonitorColumn';
import { useFocusMode } from '@shared/hooks/use-focus-mode';
import { useAuthStore } from '@shared/store/auth.store';
import { ROUTES } from '@shared/constants/api.constants';
import { UserRole } from '@shared/models/user.model';
import type { WalkInConfig } from '@shared/models/walk-in.model';
import { useWalkIn } from '../libs/use-walk-in';
import { WalkInColumn } from './WalkInColumn';
import { Notice } from './walk-in-parts';

function missingCameras(config: WalkInConfig): string[] {
  return [
    !config.faceCamera?.captureUrl && 'khuôn mặt',
    !config.entryPlateCamera?.captureUrl && 'biển số cổng vào',
    !config.exitPlateCamera?.captureUrl && 'biển số cổng ra',
  ].filter((name): name is string => !!name);
}

// ============================================================
// WalkInPage - luồng khách vãng lai (không thẻ, không tài khoản): khuôn mặt + biển số làm "vé".
// Bố cục giống màn Vào/Ra bãi: 2 cột vào/ra, mỗi cột có nút chạy lượt + tiến trình từng bước.
// Công tắc siêu âm (mặc định tắt) cho phép devkit tự mở lượt khi thấy xe đứng trước cổng.
// Camera cấu hình ở màn Cấu hình camera, ở đây chỉ cảnh báo khi còn thiếu.
// ============================================================
export function WalkInPage() {
  const role = useAuthStore((s) => s.user?.role);
  const walkIn = useWalkIn();
  const focus = useFocusMode();
  const detection = walkIn.config?.detection;
  const missing = walkIn.config ? missingCameras(walkIn.config) : [];
  // Màn Cấu hình camera chỉ ADMIN vào được
  const canConfigure = role === UserRole.ADMIN;

  const columnProps = (direction: 'entry' | 'exit') => ({
    direction,
    run: walkIn.runs[direction],
    config: walkIn.config,
    isConnected: walkIn.isConnected,
    isStarting: walkIn.isStarting === direction,
    focus: focus.active,
    onStart: () => walkIn.start(direction),
    onCancel: () => walkIn.cancel(direction),
  });

  return (
    <div className={clsx('flex flex-col', focus.active ? 'h-full gap-3 p-3' : 'gap-4')}>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="flex h-9 items-center gap-2 rounded-full bg-surface px-4 text-[14px] text-muted shadow-card">
          <span
            className={clsx('h-2 w-2 rounded-full', walkIn.isConnected ? 'animate-status-pulse bg-success' : 'bg-faint')}
          />
          <span className={walkIn.isConnected ? 'font-medium text-main' : undefined}>
            {walkIn.isConnected ? 'Đang kết nối realtime' : 'Mất kết nối realtime'}
          </span>
        </span>
        <span
          title={
            detection
              ? `Xe đứng dưới ${detection.thresholdCm}cm khoảng ${Math.round(detection.dwellMs / 1000)}s mà không ai quẹt thẻ thì tự chạy lượt khách vãng lai.`
              : undefined
          }
          className="flex h-9 items-center gap-2.5 rounded-full bg-surface pr-2 pl-4 text-[14px] text-muted shadow-card"
        >
          Cảm biến siêu âm
          <Switch
            label="Bật nhận diện siêu âm"
            checked={!!detection?.enabled}
            disabled={!detection || walkIn.isSavingDetection}
            onChange={(enabled) => walkIn.setDetection(enabled)}
          />
        </span>
        <FocusModeButton active={focus.active} onToggle={focus.active ? focus.exit : focus.enter} />
      </div>

      {missing.length > 0 && (
        // Nằm thẳng trên ảnh nền nên cần mặt thẻ riêng, nền nhạt của Notice không đủ tương phản
        <div className="rounded-2xl bg-elevated shadow-card">
          <Notice tone="warning">
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span>
                Chưa cấu hình camera {missing.join(', ')}, lượt sẽ dừng ở bước chụp ảnh.
                {!canConfigure && ' Báo quản trị viên để cấu hình.'}
              </span>
              {canConfigure && (
                <Link
                  to={ROUTES.CAMERAS}
                  className="rounded-full bg-warning px-3.5 py-1.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-85"
                >
                  Đến trang cấu hình
                </Link>
              )}
            </span>
          </Notice>
        </div>
      )}

      {walkIn.errorMessage && <Notice tone="danger">{walkIn.errorMessage}</Notice>}

      <div
        className={clsx(
          'grid grid-cols-1 lg:grid-cols-2',
          focus.active ? 'min-h-0 flex-1 gap-3 overflow-y-auto lg:overflow-hidden' : 'gap-5',
        )}
      >
        <WalkInColumn {...columnProps('entry')} />
        <WalkInColumn {...columnProps('exit')} />
      </div>
    </div>
  );
}
