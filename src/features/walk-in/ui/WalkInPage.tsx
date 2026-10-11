import { clsx } from 'clsx';
import { Switch } from '@shared/ui/Switch';
import { useAuthStore } from '@shared/store/auth.store';
import { UserRole } from '@shared/models/user.model';
import { useWalkIn } from '../libs/use-walk-in';
import { WalkInCameraSettings } from './WalkInCameraSettings';
import { WalkInColumn } from './WalkInColumn';
import { Notice } from './walk-in-parts';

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
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="flex h-9 items-center gap-2 rounded-full bg-surface px-4 text-[14px] text-muted shadow-card">
          <span
            className={clsx('h-2 w-2 rounded-full', walkIn.isConnected ? 'animate-status-pulse bg-success' : 'bg-faint')}
          />
          <span className={walkIn.isConnected ? 'font-medium text-main' : undefined}>
            {walkIn.isConnected ? 'Đang kết nối realtime' : 'Mất kết nối realtime'}
          </span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-card bg-surface px-5 py-4 shadow-card">
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold tracking-[-.015em] text-main">Nhận diện xe bằng cảm biến siêu âm</p>
          <p className="mt-0.5 text-[13px] leading-snug text-muted">
            {detection
              ? `Xe đứng dưới ${detection.thresholdCm}cm khoảng ${Math.round(detection.dwellMs / 1000)}s mà không ai quẹt thẻ thì tự chạy lượt khách vãng lai.`
              : 'Đang tải cấu hình…'}
          </p>
        </div>
        <span className={clsx('text-[13px] font-semibold', detection?.enabled ? 'text-brand' : 'text-muted')}>
          {detection?.enabled ? 'Đang bật' : 'Đang tắt'}
        </span>
        <Switch
          label="Bật nhận diện siêu âm"
          checked={!!detection?.enabled}
          disabled={!detection || walkIn.isSavingDetection}
          onChange={(enabled) => walkIn.setDetection(enabled)}
        />
      </div>

      <WalkInCameraSettings config={walkIn.config} canEdit={isAdmin} />

      {walkIn.errorMessage && <Notice tone="danger">{walkIn.errorMessage}</Notice>}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <WalkInColumn {...columnProps('entry')} />
        <WalkInColumn {...columnProps('exit')} />
      </div>
    </div>
  );
}
