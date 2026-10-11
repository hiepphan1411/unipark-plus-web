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
// DataTable - bảng danh sách chung của các màn quản trị, dáng thẻ nhóm iOS: bo 24px, vạch tóc
// giữa các dòng, tiêu đề cột chữ thường màu phụ (không IN HOA). Cuộn ngang trên màn hẹp, dòng
// bấm được khi có onRowClick, có trạng thái đang tải / trống.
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
        'overflow-hidden rounded-card bg-surface shadow-card transition-opacity duration-200',
        isFetching && !isLoading && 'opacity-70',
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-[14.5px]" style={{ minWidth }}>
          <thead>
            <tr className="border-b border-subtle">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={clsx(
                    'px-4 pt-3.5 pb-2.5 text-[13px] font-medium whitespace-nowrap text-muted first:pl-5 last:pr-5',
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
                    <td key={column.key} className="px-4 py-4 first:pl-5 last:pr-5">
                      <span className="block h-3 w-3/4 animate-pulse rounded-full bg-accent" />
                    </td>
                  ))}
                </tr>
              ))}
            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-14 text-center text-[15px] text-muted">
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
                    'border-b border-subtle transition-colors duration-150 last:border-0',
                    onRowClick && 'cursor-pointer hover:bg-main/[0.03] active:bg-main/[0.06]',
                  )}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={clsx(
                        'px-4 py-3 align-middle text-body first:pl-5 last:pr-5',
                        ALIGN[column.align ?? 'left'],
                        column.className,
                      )}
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
