import { clsx } from 'clsx';
import { Panel } from '@shared/ui/layout';
import { useAuthStore } from '@shared/store/auth.store';
import { UserRole } from '@shared/models/user.model';
import { useWalkIn } from '../libs/use-walk-in';
import { WalkInCameraSettings } from './WalkInCameraSettings';
import { WalkInColumn } from './WalkInColumn';
import { Notice, Switch } from './walk-in-parts';

// ============================================================
// WalkInPage - luồng khách vãng lai (không thẻ, không tài khoản): khuôn mặt + biển số làm "vé".
// Bố cục giống màn Vào/Ra bãi: 2 cột vào/ra, mỗi cột có nút chạy lượt + tiến trình từng bước.
// Công tắc siêu âm (mặc định tắt) cho phép devkit tự mở lượt khi thấy xe đứng trước cổng.
// ============================================================
export function WalkInPage() {
  const role = useAuthStore((s) => s.user?.role);
  const walkIn = useWalkIn();
  const detection = walkIn.config?.detection;
  // Sửa camera dùng API /admin/cameras (chỉ ADMIN) - bảo vệ chỉ xem
  const isAdmin = role === UserRole.ADMIN;

  const columnProps = (direction: 'entry' | 'exit') => ({
    direction,
    run: walkIn.runs[direction],
    config: walkIn.config,
    isConnected: walkIn.isConnected,
    isStarting: walkIn.isStarting === direction,
    onStart: () => walkIn.start(direction),
    onCancel: () => walkIn.cancel(direction),
  });

  return (
    <div className="flex flex-col gap-5">
      <Panel
        aside={
          <span className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted">
            <span
              className={clsx('h-2 w-2 rounded-full', walkIn.isConnected ? 'bg-success animate-status-pulse' : 'bg-muted')}
            />
            {walkIn.isConnected ? 'Đang kết nối realtime' : 'Mất kết nối realtime'}
          </span>
        }
      >
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-subtle bg-accent p-3.5">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-main">Nhận diện xe bằng cảm biến siêu âm</p>
            <p className="text-xs text-muted">
              {detection
                ? `Xe đứng dưới ${detection.thresholdCm}cm khoảng ${Math.round(detection.dwellMs / 1000)}s mà không ai quẹt thẻ thì tự chạy lượt khách vãng lai.`
                : 'Đang tải cấu hình…'}
            </p>
          </div>
          <span className={clsx('text-xs font-semibold', detection?.enabled ? 'text-brand' : 'text-muted')}>
            {detection?.enabled ? 'Đang bật' : 'Đang tắt'}
          </span>
          <Switch
            label="Bật nhận diện siêu âm"
            checked={!!detection?.enabled}
            disabled={!detection || walkIn.isSavingDetection}
            onChange={(enabled) => walkIn.setDetection(enabled)}
          />
        </div>

        <div className="mb-5">
          <WalkInCameraSettings config={walkIn.config} canEdit={isAdmin} />
        </div>

        {walkIn.errorMessage && (
          <div className="mb-5">
            <Notice tone="danger">{walkIn.errorMessage}</Notice>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <WalkInColumn {...columnProps('entry')} />
          <WalkInColumn {...columnProps('exit')} />
        </div>
      </Panel>
    </div>
  );
}
