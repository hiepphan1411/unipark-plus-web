import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';

// ============================================================
// OptionGrid - nhóm thẻ chọn một (radio) dùng chung cho các panel của trang Cài đặt
// ============================================================
export function OptionGrid<T extends string>({
  options,
  value,
  onChange,
  label,
  disabled,
}: {
  options: { value: T; label: string; desc: string; icon: IconName }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className={clsx('grid gap-3', options.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2')} role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={clsx(
              'flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-200 ease-expo',
              active ? 'border-brand bg-brand-soft' : 'border-subtle bg-accent hover:border-strong hover:bg-surface',
            )}
          >
            <span
              className={clsx(
                'grid h-9 w-9 shrink-0 place-items-center rounded-xl border bg-surface',
                active ? 'border-brand text-brand' : 'border-subtle text-muted',
              )}
            >
              <Icon name={option.icon} size={17} strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-main">{option.label}</span>
              <span className="block text-xs leading-relaxed text-muted">{option.desc}</span>
            </span>
            {active && <Icon name="check" size={16} strokeWidth={2.4} className="mt-0.5 shrink-0 text-brand" />}
          </button>
        );
      })}
    </div>
  );
}
