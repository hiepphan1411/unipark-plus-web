import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';

// ============================================================
// OptionGrid - nhóm thẻ chọn một (radio) của trang Cài đặt, dáng OptionCard bên mobile:
// icon màu nhấn (không đặt trong ô màu), tiêu đề đậm, mô tả ngắn, vòng chọn tròn bên phải.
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
    <div
      className={clsx('grid gap-2.5', options.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2')}
      role="radiogroup"
      aria-label={label}
    >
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
              'flex items-start gap-3 rounded-[18px] border-2 px-3.5 py-3 text-left',
              'transition-[background-color,border-color,transform] duration-200 ease-expo active:scale-[.985]',
              active ? 'border-brand bg-brand-soft' : 'border-transparent bg-main/[0.035] hover:bg-main/[0.06]',
            )}
          >
            <Icon name={option.icon} size={20} strokeWidth={1.9} className="mt-px shrink-0 text-brand" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold tracking-[-.015em] text-main">{option.label}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-muted">{option.desc}</span>
            </span>
            {active ? (
              <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
                <Icon name="check" size={12} strokeWidth={3} />
              </span>
            ) : (
              <span className="mt-px h-5 w-5 shrink-0 rounded-full border-[1.5px] border-faint" />
            )}
          </button>
        );
      })}
    </div>
  );
}
