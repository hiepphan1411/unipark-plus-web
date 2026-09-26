import { Icon } from '@shared/ui/layout';

interface PagerProps {
  page: number;
  limit: number;
  total: number;
  onChange: (page: number) => void;
}

// Phân trang gọn dùng chung cho 2 màn uy tín
export function Pager({ page, limit, total, onChange }: PagerProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (total <= limit) return null;

  return (
    <div className="flex items-center justify-between gap-3 text-xs text-muted">
      <span>
        Trang {page}/{totalPages} · {total} mục
      </span>
      <div className="flex gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          aria-label="Trang trước"
          className="grid h-8 w-8 place-items-center rounded-lg border border-subtle bg-surface text-body transition-colors hover:border-strong disabled:opacity-40"
        >
          <Icon name="chevronLeft" size={14} />
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          aria-label="Trang sau"
          className="grid h-8 w-8 place-items-center rounded-lg border border-subtle bg-surface text-body transition-colors hover:border-strong disabled:opacity-40"
        >
          <Icon name="chevronRight" size={14} />
        </button>
      </div>
    </div>
  );
}
