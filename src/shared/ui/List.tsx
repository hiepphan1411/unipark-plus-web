import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from './layout/Icon';

// ============================================================
// List / ListItem - danh sách trong thẻ kiểu nhóm iOS (ListRow bên mobile): vạch tóc giữa các dòng,
// icon đầu dòng màu nhấn KHÔNG đặt trong ô màu (người dùng chê ô icon tô màu từng dòng),
// tiêu đề 15px + dòng phụ màu nhạt, phần cuối dòng (giá trị, nhãn, mũi tên).
// Đặt thẳng trong Panel: List tự lùi -mx-2 để vùng rê chuột bo tròn sát mép nội dung.
// ============================================================
export function List({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul
      className={clsx(
        '-mx-2 flex flex-col',
        // Vạch ngăn giữa hai dòng liền kề, thụt 8px hai bên cho khớp lề chữ
        '[&>li+li]:before:absolute [&>li+li]:before:inset-x-2 [&>li+li]:before:top-0 [&>li+li]:before:h-px [&>li+li]:before:bg-subtle',
        className,
      )}
    >
      {children}
    </ul>
  );
}

interface ListItemProps {
  /** Icon, avatar hoặc ảnh nhỏ đầu dòng */
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Giá trị / nhãn / nút ở cuối dòng */
  trailing?: ReactNode;
  /** Mũi tên ›  cho dòng mở sang màn/bảng khác */
  chevron?: boolean;
  onClick?: () => void;
  /** Cho phép tiêu đề/dòng phụ xuống dòng thay vì cắt "…" */
  wrap?: boolean;
}

export function ListItem({ leading, title, subtitle, trailing, chevron, onClick, wrap }: ListItemProps) {
  const body = (
    <>
      {leading && <span className="flex shrink-0 items-center">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span
          className={clsx('block text-[15px] font-medium tracking-[-.012em] text-main', !wrap && 'truncate')}
        >
          {title}
        </span>
        {subtitle && (
          <span className={clsx('mt-0.5 block text-[13px] leading-snug text-muted', !wrap && 'truncate')}>
            {subtitle}
          </span>
        )}
      </span>
      {trailing && <span className="flex shrink-0 items-center gap-2">{trailing}</span>}
      {chevron && <Icon name="chevronRight" size={16} strokeWidth={2.3} className="shrink-0 text-faint" />}
    </>
  );

  const rowClass = 'flex w-full items-center gap-3 rounded-[14px] px-2 py-2.5 text-left';
  return (
    <li className="relative">
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className={clsx(rowClass, 'transition-colors duration-150 hover:bg-main/[0.04] active:bg-main/[0.07]')}
        >
          {body}
        </button>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
    </li>
  );
}

/** Trạng thái trống trong thẻ: một dòng chữ đậm + dòng giải thích, canh giữa */
export function EmptyState({ title, description, icon }: { title: string; description?: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-4 py-10 text-center">
      {icon && <span className="mb-1 text-faint">{icon}</span>}
      <p className="text-[15px] font-semibold tracking-[-.01em] text-main">{title}</p>
      {description && <p className="max-w-[320px] text-[13px] leading-snug text-muted">{description}</p>}
    </div>
  );
}
