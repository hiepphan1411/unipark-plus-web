import type { ButtonHTMLAttributes } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';

// ============================================================
// ShellButton - nút hành động ở header của AppShell (cạnh tiêu đề lớn).
//
// Khác shared/ui/Button (nút trong form): cao 40px, `surface` là viên thuốc nền thẻ nổi trên
// nền trang, `primary` là nền màu nhấn đặc - giống nút ở đầu màn bên mobile.
// ============================================================
interface ShellButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: IconName;
  variant?: 'surface' | 'primary';
}

export function ShellButton({ icon, variant = 'surface', children, className, ...props }: ShellButtonProps) {
  return (
    <button
      type="button"
      className={clsx(
        'flex h-10 items-center gap-2 rounded-full pr-[18px] text-[15px] font-semibold tracking-[-.01em]',
        icon ? 'pl-3.5' : 'pl-[18px]',
        'transition-[background-color,transform,box-shadow] duration-200 ease-expo active:scale-[.97]',
        variant === 'primary'
          ? 'bg-brand text-on-brand hover:bg-brand-dark'
          : 'bg-surface text-main shadow-card hover:shadow-raised',
        className,
      )}
      {...props}
    >
      {icon && (
        <Icon
          name={icon}
          size={18}
          strokeWidth={2}
          className={variant === 'primary' ? undefined : 'text-brand'}
        />
      )}
      {children}
    </button>
  );
}
