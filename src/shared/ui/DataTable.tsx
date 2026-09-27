import type { ReactNode } from 'react';
import { clsx } from 'clsx';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: 'left' | 'right' | 'center';
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
  isFetching?: boolean;
  emptyText?: string;
  minWidth?: number;
}

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' };

// ============================================================
// DataTable - bảng danh sách chung của các màn quản trị: cuộn ngang trên màn hẹp,
// dòng bấm được khi có onRowClick, trạng thái đang tải / trống
// ============================================================
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  isLoading,
  isFetching,
  emptyText = 'Không có dữ liệu phù hợp bộ lọc.',
  minWidth = 720,
}: DataTableProps<T>) {
  return (
    <div
      className={clsx(
        'overflow-hidden rounded-2xl border border-subtle bg-surface shadow-card transition-opacity',
        isFetching && !isLoading && 'opacity-70',
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm" style={{ minWidth }}>
          <thead>
            <tr className="border-b border-subtle bg-accent/60">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={clsx(
                    'px-4 py-2.5 text-[11.5px] font-semibold tracking-wide whitespace-nowrap text-muted uppercase',
                    ALIGN[column.align ?? 'left'],
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: 5 }, (_, i) => (
                <tr key={`sk-${i}`} className="border-b border-subtle last:border-0">
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 py-3.5">
                      <span className="block h-3 w-3/4 animate-pulse rounded bg-accent" />
                    </td>
                  ))}
                </tr>
              ))}
            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-muted">
                  {emptyText}
                </td>
              </tr>
            )}
            {!isLoading &&
              rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={clsx(
                    'border-b border-subtle transition-colors last:border-0',
                    onRowClick && 'cursor-pointer hover:bg-accent/70',
                  )}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={clsx('px-4 py-3 align-middle text-body', ALIGN[column.align ?? 'left'], column.className)}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
