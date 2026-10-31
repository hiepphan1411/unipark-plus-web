import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { ShellButton } from './layout';

/**
 * Nút phóng to dùng chung cho các màn giám sát. Chỉ trên màn đủ rộng mới hiện chữ, để hàng trạng
 * thái không xuống dòng.
 */
export function FocusModeButton({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <ShellButton
      id="focus-mode-toggle"
      icon={active ? 'shrink' : 'expand'}
      className="ml-auto h-9"
      aria-pressed={active}
      onClick={onToggle}
    >
      {active ? 'Thu nhỏ' : 'Toàn màn hình'}
    </ShellButton>
  );
}

// ============================================================
// MonitorColumn - 1 cột của màn giám sát cổng: ảnh camera tràn ngang là phần chính, thao tác và kết
// quả nằm dưới. Khi phóng to (từ lg) ảnh chiếm hết chiều cao còn lại, phần dưới tự cuộn trong
// ngưỡng để luôn thấy ảnh; màn hẹp vẫn xếp chồng 2 cột và cuộn cả trang.
// ============================================================
export function MonitorColumn({
  title,
  aside,
  focus,
  compact,
  media,
  children,
}: {
  title: string;
  aside?: ReactNode;
  focus: boolean;
  /** Ảnh thấp lại nhường chỗ cho ô nhập, để nút xác nhận không rơi xuống dưới mép màn hình */
  compact?: boolean;
  /** Ảnh camera - phần tử lấp đầy khung (absolute inset-0) */
  media: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      className={clsx(
        'flex min-w-0 flex-col overflow-hidden rounded-card bg-surface shadow-card',
        focus && 'lg:h-full lg:min-h-0',
      )}
    >
      <header className="flex items-center gap-3 px-4 py-3">
        <h3 className="min-w-0 flex-1 text-[20px] font-bold tracking-[-.025em] text-main">{title}</h3>
        {aside}
      </header>
      {/* Luôn nền đen như màn hình camera, kể cả chưa có ảnh, để không lẫn với ảnh nền phía sau */}
      <div
        className={clsx(
          'relative w-full bg-black',
          compact ? 'aspect-video' : 'aspect-[4/3]',
          focus && 'lg:aspect-auto lg:min-h-0 lg:flex-1',
        )}
      >
        {media}
      </div>
      <div className={clsx('flex min-h-0 flex-col gap-3 p-4', focus && 'lg:max-h-[46%] lg:shrink-0 lg:overflow-y-auto')}>
        {children}
      </div>
    </section>
  );
}
