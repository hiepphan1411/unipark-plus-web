import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { clsx } from 'clsx';
import { Spinner } from './LoadingSpinner';

// ============================================================
// Button - nút viên thuốc kiểu iOS, cùng bộ biến thể với Button bên mobile:
//  primary     nền màu nhấn đặc (hành động chính)
//  secondary   nền màu nhấn nhạt + chữ màu nhấn (hành động phụ, Huỷ trong form)
//  neutral     nền xám trong mờ + chữ thường
//  ghost       không nền, chỉ hiện nền khi rê chuột
//  danger      nền đỏ nhạt + chữ đỏ (khoá, xoá - còn bước xác nhận phía sau)
//  destructive nền đỏ đặc (nút xác nhận cuối cùng của thao tác không hoàn tác được)
// ============================================================
export type ButtonVariant = 'primary' | 'secondary' | 'neutral' | 'ghost' | 'danger' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-3.5 text-[13.5px]',
  md: 'h-10 gap-2 px-[18px] text-[15px]',
  lg: 'h-12 gap-2 px-6 text-[16px]',
};

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-on-brand hover:bg-brand-dark',
  secondary: 'bg-brand-soft text-brand hover:bg-brand/20',
  neutral: 'bg-accent text-main hover:bg-main/[0.1]',
  ghost: 'bg-transparent text-muted hover:bg-accent hover:text-main',
  danger: 'bg-danger/12 text-danger hover:bg-danger/18',
  destructive: 'bg-danger text-white hover:brightness-95',
};

// Nút đặc bị khoá chuyển sang nền xám + chữ xám như iOS thay vì làm mờ màu nhấn
const SOLID = new Set<ButtonVariant>(['primary', 'destructive']);

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  children,
  className,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled ?? isLoading;
  const muted = isDisabled && !isLoading && SOLID.has(variant);

  return (
    <button
      type={type}
      className={clsx(
        'relative inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-[-.01em] whitespace-nowrap',
        'transition-[background-color,color,transform,filter,opacity] duration-200 ease-expo',
        'enabled:active:scale-[.97] disabled:cursor-not-allowed',
        SIZE[size],
        muted ? 'bg-accent text-faint' : VARIANT[variant],
        isDisabled && !muted && !isLoading && 'opacity-45',
        fullWidth && 'w-full',
        className,
      )}
      disabled={isDisabled}
      {...props}
    >
      {isLoading ? (
        <Spinner size={size === 'lg' ? 18 : 16} />
      ) : (
        leftIcon && <span className="-ml-0.5 flex shrink-0 items-center">{leftIcon}</span>
      )}
      {children}
      {!isLoading && rightIcon && <span className="-mr-0.5 flex shrink-0 items-center">{rightIcon}</span>}
    </button>
  );
}
