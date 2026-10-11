import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import { formatClock } from '../libs/dashboard.format';

interface DashboardToolbarProps {
  updatedAt: number;
  isFetching: boolean;
  onRefresh: () => void;
  /** Bộ lọc bên trái (chọn kỳ) hoặc trạng thái realtime */
  children?: ReactNode;
}

// Hàng bộ lọc duy nhất phía trên toàn bộ chart
export function DashboardToolbar({ updatedAt, isFetching, onRefresh, children }: DashboardToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {children}
      <div className="ml-auto flex items-center gap-2.5 text-[13px] text-muted">
        {updatedAt > 0 && <span>Cập nhật lúc {formatClock(updatedAt)}</span>}
        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          aria-label="Làm mới số liệu"
          title="Làm mới số liệu"
          className="grid h-9 w-9 place-items-center rounded-full bg-surface text-brand shadow-card transition-[transform,box-shadow] duration-200 hover:shadow-raised active:scale-90 disabled:opacity-60"
        >
          <Icon name="refresh" size={17} strokeWidth={2.2} className={clsx(isFetching && 'animate-spin')} />
        </button>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-5" aria-busy="true" aria-label="Đang tải số liệu">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-[124px] rounded-[22px] bg-surface" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="h-[340px] rounded-card bg-surface lg:col-span-2" />
        <div className="h-[340px] rounded-card bg-surface" />
      </div>
    </div>
  );
}
