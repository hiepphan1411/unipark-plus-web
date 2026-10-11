import { Icon } from './layout/Icon';

interface PagerProps {
  page: number;
  limit: number;
  total: number;
  onChange: (page: number) => void;
}

const NAV_BUTTON =
  'grid h-8 w-8 place-items-center rounded-full bg-surface text-main shadow-card transition-[transform,opacity] duration-200 ' +
  'enabled:hover:text-brand enabled:active:scale-95 disabled:opacity-35';

// Phân trang gọn dùng chung cho các màn danh sách
export function Pager({ page, limit, total, onChange }: PagerProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (total <= limit) return null;

  return (
    <div className="flex items-center justify-between gap-3 px-1 text-[13px] text-muted">
      <span>
        Trang <span className="font-semibold text-main tabular-nums">{page}</span>/{totalPages}, {total} mục
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          aria-label="Trang trước"
          className={NAV_BUTTON}
        >
          <Icon name="chevronLeft" size={16} strokeWidth={2.2} />
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          aria-label="Trang sau"
          className={NAV_BUTTON}
        >
          <Icon name="chevronRight" size={16} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}
