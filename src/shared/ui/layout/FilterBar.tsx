import { clsx } from 'clsx';
import { Icon } from './Icon';

// ============================================================
// FilterBar — thanh lọc dữ liệu trên cùng của DataGrid
//
// Hỗ trợ dropdown + search input, responsive.
// ============================================================
export interface FilterConfig {
  key: string;
  label: string;
  type: 'select' | 'search';
  options?: { value: string; label: string }[];
  placeholder?: string;
}

interface FilterBarProps {
  filters: FilterConfig[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  className?: string;
}

export function FilterBar({ filters, values, onChange, className }: FilterBarProps) {
  return (
    <div className={clsx('flex flex-wrap items-center gap-2', className)}>
      {filters.map((f) => {
        if (f.type === 'search') {
          return (
            <div key={f.key} className="relative">
              <Icon
                name="search"
                size={14}
                strokeWidth={2}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
              />
              <input
                type="text"
                placeholder={f.placeholder ?? f.label}
                value={values[f.key] ?? ''}
                onChange={(e) => onChange(f.key, e.target.value)}
                className="h-9 w-52 rounded-xl border border-subtle bg-surface pl-8 pr-3 text-xs text-body
                           placeholder:text-muted/60 focus:border-brand focus:outline-none
                           transition-colors duration-150"
              />
            </div>
          );
        }

        return (
          <select
            key={f.key}
            value={values[f.key] ?? ''}
            onChange={(e) => onChange(f.key, e.target.value)}
            className="h-9 rounded-xl border border-subtle bg-surface px-3 text-xs text-body
                       focus:border-brand focus:outline-none transition-colors duration-150
                       cursor-pointer"
          >
            <option value="">{f.label}</option>
            {f.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );
      })}
    </div>
  );
}
