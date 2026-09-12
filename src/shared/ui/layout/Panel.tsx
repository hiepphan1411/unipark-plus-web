import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';

// ============================================================
// Panel - khối nội dung chuẩn bên trong AppShell (thay cho class .card cũ).
// ============================================================
interface PanelProps {
  children: ReactNode;
  className?: string;
  /** Tiêu đề nhỏ ở đầu khối */
  title?: string;
  /** Icon đứng trước tiêu đề */
  icon?: IconName;
  /** Nút/nhãn phụ nằm bên phải tiêu đề */
  aside?: ReactNode;
}

export function Panel({ children, className, title, icon, aside }: PanelProps) {
  return (
    <section
      className={clsx(
        'rounded-2xl border border-subtle bg-surface p-5 shadow-card',
        'transition-shadow duration-200 hover:shadow-card-hover',
        className
      )}
    >
      {(title ?? aside) && (
        <header className="mb-4 flex items-center gap-2">
          {icon && <Icon name={icon} size={16} strokeWidth={1.9} className="shrink-0 text-brand" />}
          {title && (
            <h2 className="flex-1 text-sm font-semibold tracking-[-.01em] text-main">{title}</h2>
          )}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}
