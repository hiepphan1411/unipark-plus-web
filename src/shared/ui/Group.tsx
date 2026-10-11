import type { ReactNode } from 'react';
import { clsx } from 'clsx';

// ============================================================
// Nhóm kiểu Cài đặt iOS (Group / ListRow / SectionHeader bên mobile) - dùng trong Drawer/Modal
// nền xám và những chỗ cần liệt kê "nhãn - giá trị":
//
//   <Section title="Hồ sơ">
//     <Group>
//       <InfoRow label="Mã SV/GV" value="22719711" />
//       <GroupItem>…nội dung tự do…</GroupItem>
//     </Group>
//   </Section>
// ============================================================
export function Section({ title, aside, children, className }: { title?: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={clsx('flex flex-col', className)}>
      {(title ?? aside) && (
        <div className="mb-1.5 flex min-h-5 items-end justify-between gap-3 px-4">
          {title && <h3 className="text-[13px] font-medium text-muted">{title}</h3>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** Thẻ nhóm bo 20px, vạch tóc giữa các dòng (thụt 16px trái như iOS) */
export function Group({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={clsx(
        'overflow-hidden rounded-[20px] bg-surface',
        '[&>*+*]:relative [&>*+*]:before:absolute [&>*+*]:before:top-0 [&>*+*]:before:right-0 [&>*+*]:before:left-4 [&>*+*]:before:h-px [&>*+*]:before:bg-subtle',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Dòng nhãn bên trái - giá trị màu phụ bên phải (như dòng thông tin trong Cài đặt) */
export function InfoRow({ label, value, valueClassName }: { label: ReactNode; value: ReactNode; valueClassName?: string }) {
  return (
    <div className="flex min-h-11 items-center gap-4 px-4 py-2.5">
      <span className="shrink-0 text-[15px] text-main">{label}</span>
      <span className={clsx('min-w-0 flex-1 truncate text-right text-[15px] text-muted', valueClassName)}>{value}</span>
    </div>
  );
}

/** Dòng nội dung tự do trong Group, cùng lề với InfoRow */
export function GroupItem({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('flex min-h-11 items-center gap-3 px-4 py-2.5', className)}>{children}</div>;
}

/** Ô số liệu nhỏ (StatCard bên mobile): nhãn 12px + số đậm */
export function StatTile({ label, value, tone }: { label: string; value: ReactNode; tone?: 'danger' | 'success' }) {
  return (
    <div className="min-w-0 rounded-[18px] bg-surface px-3.5 py-3">
      <p className="truncate text-[12px] font-medium text-muted">{label}</p>
      <p
        className={clsx(
          'mt-0.5 truncate text-[19px] leading-tight font-bold tracking-[-.025em] tabular-nums',
          tone === 'danger' ? 'text-danger' : tone === 'success' ? 'text-success' : 'text-main',
        )}
      >
        {value}
      </p>
    </div>
  );
}
