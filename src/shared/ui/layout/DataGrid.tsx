import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';

// ============================================================
// DataGrid — bảng dữ liệu tái sử dụng
//
// Hỗ trợ: sort, pagination, row click, animate-row-in.
// ============================================================
export interface DataGridColumn<T> {
  key: string;
  header: string;
  /** Render ô tuỳ chỉnh */
  render?: (row: T, index: number) => React.ReactNode;
  /** Lấy giá trị text mặc định khi không có render */
  accessor?: (row: T) => string | number;
  /** Cho phép sort */
  sortable?: boolean;
  /** Class thêm cho cột */
  className?: string;
  /** Độ rộng cố định (arbitrary TW) */
  width?: string;
}

interface DataGridProps<T> {
  columns: DataGridColumn<T>[];
  data: T[];
  loading?: boolean;
  /** Key duy nhất cho mỗi dòng */
  rowKey: (row: T, index: number) => string | number;
  onRowClick?: (row: T) => void;
  /** Class tuỳ chỉnh cho dòng */
  rowClassName?: (row: T) => string;
  /** Hiện khi không có data */
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
  /** Số dòng mỗi trang, 0 = không phân trang */
  pageSize?: number;
  /** Sticky header */
  stickyHeader?: boolean;
}

export function DataGrid<T>({
  columns,
  data,
  loading = false,
  rowKey,
  onRowClick,
  rowClassName,
  emptyMessage = 'Không có dữ liệu',
  emptyIcon,
  pageSize = 10,
  stickyHeader = false,
}: DataGridProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);

  // Sắp xếp
  const sorted = useMemo(() => {
    if (!sortKey) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.accessor) return data;
    return [...data].sort((a, b) => {
      const va = col.accessor!(a);
      const vb = col.accessor!(b);
      const cmp = va < vb ? -1 : va > vb ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [data, sortKey, sortDir, columns]);

  // Phân trang
  const totalPages = pageSize > 0 ? Math.ceil(sorted.length / pageSize) : 1;
  const pageData = pageSize > 0 ? sorted.slice(page * pageSize, (page + 1) * pageSize) : sorted;

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(0);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        {emptyIcon ?? (
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent text-muted">
            <Icon name="search" size={24} strokeWidth={1.5} />
          </span>
        )}
        <p className="text-sm text-muted">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-xl border border-subtle">
        <table className="w-full text-sm">
          <thead>
            <tr className={clsx('border-b border-subtle bg-accent', stickyHeader && 'sticky top-0 z-10')}>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={clsx(
                    'px-3 py-2.5 text-left text-xs font-semibold tracking-wide text-muted uppercase',
                    col.sortable && 'cursor-pointer select-none hover:text-main',
                    col.width,
                    col.className,
                  )}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.header}
                    {col.sortable && sortKey === col.key && (
                      <span className="text-brand">{sortDir === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageData.map((row, i) => (
              <tr
                key={rowKey(row, i)}
                style={{ animationDelay: `${i * 30}ms` }}
                className={clsx(
                  'animate-row-in border-b border-subtle bg-surface last:border-0',
                  'transition-colors duration-150',
                  onRowClick && 'cursor-pointer hover:bg-accent',
                  rowClassName?.(row),
                )}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((col) => (
                  <td key={col.key} className={clsx('px-3 py-2.5 text-body', col.className)}>
                    {col.render ? col.render(row, page * pageSize + i) : col.accessor?.(row) ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pageSize > 0 && totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            {page * pageSize + 1} – {Math.min((page + 1) * pageSize, sorted.length)} / {sorted.length}
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-subtle bg-surface px-2.5 py-1.5 font-medium
                         transition-colors hover:bg-accent disabled:opacity-40"
            >
              ←
            </button>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-subtle bg-surface px-2.5 py-1.5 font-medium
                         transition-colors hover:bg-accent disabled:opacity-40"
            >
              →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
