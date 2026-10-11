import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

// ============================================================
// Panel - thẻ nội dung chuẩn bên trong AppShell, dáng thẻ nhóm của iOS (Group bên mobile):
// bo 24px, nền thẻ phẳng trên nền xám, không viền. Tiêu đề chữ đậm, không kèm icon - icon nhỏ
// cạnh tiêu đề trông "đơn giản quá" (góp ý của người dùng bên mobile).
// ============================================================
interface PanelProps {
  children: ReactNode;
  className?: string;
  /** Tiêu đề ở đầu thẻ */
  title?: string;
  /** Dòng mô tả ngắn dưới tiêu đề */
  subtitle?: ReactNode;
  /** Nút/nhãn phụ nằm bên phải tiêu đề */
  aside?: ReactNode;
}

export function Panel({ children, className, title, subtitle, aside }: PanelProps) {
  return (
    <section className={cn('min-w-0 rounded-card bg-surface p-5 shadow-card', className)}>
      {(title ?? aside) && (
        <header className="mb-4 flex min-h-7 flex-wrap items-center gap-x-3 gap-y-2">
          {title && (
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] leading-tight font-semibold tracking-[-.022em] text-main">{title}</h2>
              {subtitle && <p className="mt-1 text-[13px] text-muted">{subtitle}</p>}
            </div>
          )}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}
