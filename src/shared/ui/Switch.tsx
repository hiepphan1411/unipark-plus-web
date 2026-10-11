import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from './layout/Icon';

// ============================================================
// Switch - công tắc kiểu iOS: rãnh màu nhấn khi bật (trackColor primary như ListRow bên mobile),
// xám khi tắt, núm tròn trắng có bóng. Núm luôn trắng ở cả chế độ tối như iOS.
// ============================================================
export function Switch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  /** Nhãn cho trình đọc màn hình khi công tắc đứng một mình */
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative h-7 w-[46px] shrink-0 rounded-full transition-colors duration-300 ease-expo disabled:opacity-45',
        checked ? 'bg-brand' : 'bg-main/[0.16]',
      )}
    >
      <span
        className={clsx(
          'absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow-[0_3px_8px_rgb(0_0_0/0.15),0_1px_1px_rgb(0_0_0/0.16)]',
          'transition-transform duration-300 ease-spring',
          checked && 'translate-x-[18px]',
        )}
      />
    </button>
  );
}

/**
 * Checkbox tròn kiểu iOS (như ô chọn của OptionCard bên mobile): đã chọn = tròn màu nhấn có dấu
 * tích, chưa chọn = vòng tròn viền mảnh. Bọc trong <label> để bấm cả dòng chữ.
 */
export function Checkbox({
  checked,
  onChange,
  disabled,
  children,
  className,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <label
      className={clsx(
        'inline-flex cursor-pointer items-center gap-2.5 text-[15px] text-main select-none',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        aria-hidden
        className={clsx(
          'grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full transition-colors duration-200',
          'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand/50',
          checked ? 'bg-brand text-on-brand' : 'border-[1.5px] border-faint',
        )}
      >
        {checked && <Icon name="check" size={13} strokeWidth={3} />}
      </span>
      {children}
    </label>
  );
}
