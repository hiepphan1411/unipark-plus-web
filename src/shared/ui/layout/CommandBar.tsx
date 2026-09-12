import { Icon } from './Icon';

// ============================================================
// CommandBar - thanh ink gọn ở đỉnh. Chip giữa là MÀN ĐANG MỞ, có nút × để đóng
// và quay lại màn gần nhất trong lịch sử.
// ============================================================
interface CommandBarProps {
  /** Nhãn của màn đang mở - hiển thị trong chip */
  pageTitle: string;
  /** Chữ viết tắt trên avatar (2 ký tự) */
  userInitials?: string;
  onOpenPalette: () => void;
  onCloseTab: () => void;
}

export function CommandBar({
  pageTitle,
  userInitials = 'UP',
  onOpenPalette,
  onCloseTab,
}: CommandBarProps) {
  return (
    <div className="pointer-events-none sticky top-0 z-40 flex justify-center px-5 pt-[22px]">
      <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-ink py-2 pr-2.5 pl-2 shadow-bar">
        <div className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[10px] bg-ink-soft text-on-ink">
          <Icon name="cmd" size={17} strokeWidth={1.8} />
        </div>
        <span className="text-[15px] font-bold tracking-[-.01em] text-on-ink">
          UniPark<span className="text-ink-accent">+</span>
        </span>
        <span className="h-[7px] w-[7px] shrink-0 animate-status-pulse rounded-full bg-success" />

        {/* Chip màn đang mở - key đổi theo tiêu đề để chạy lại animation pop-in */}
        <div
          key={pageTitle}
          className="flex animate-pill-in items-center gap-1 rounded-full border border-ink-line bg-ink-soft py-1 pr-[5px] pl-3"
        >
          <span className="text-sm font-semibold tracking-[-.01em] whitespace-nowrap text-on-ink">
            {pageTitle}
          </span>
          <button
            type="button"
            title="Đóng màn hình này"
            aria-label="Đóng màn hình này"
            onClick={onCloseTab}
            className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full text-on-ink/60
                       transition-[background-color,color,transform] duration-300 ease-expo
                       hover:rotate-90 hover:bg-ink-line hover:text-on-ink"
          >
            <Icon name="close" size={13} strokeWidth={2.4} />
          </button>
        </div>

        <div className="mx-0.5 h-5 w-px bg-ink-line" />
        <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink-line text-[11px] font-bold text-on-ink">
          {userInitials}
        </div>
        <button
          type="button"
          onClick={onOpenPalette}
          title="Mở bảng lệnh (Ctrl/⌘ + K)"
          className="rounded-lg border border-ink-line bg-ink-soft px-[9px] py-1.5 text-[11px] font-bold tracking-[.06em] text-on-ink/70
                     transition-colors duration-200 hover:border-ink-accent hover:bg-ink-line hover:text-on-ink"
        >
          ⌘K
        </button>
      </div>
    </div>
  );
}
