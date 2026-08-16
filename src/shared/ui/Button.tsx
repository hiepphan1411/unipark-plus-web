import type { ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

// ============================================================
// Button Component
// ============================================================
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size: _size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  children,
  className,
  disabled,
  ...props
}: ButtonProps) {
  const variantClass = {
    primary: 'btn btn-primary',
    secondary: 'btn btn-secondary',
    ghost: 'btn btn-ghost',
    danger: 'btn',
  }[variant];

  const dangerStyle =
    variant === 'danger'
      ? {
          background: 'var(--color-danger-alpha)',
          color: 'var(--color-danger)',
          border: '1.5px solid var(--color-danger-alpha)',
          padding: '0 1.25rem',
          height: 'var(--input-height-md)',
        }
      : undefined;

  return (
    <button
      className={clsx(
        variantClass,
        fullWidth && 'w-full',
        className
      )}
      style={dangerStyle}
      disabled={disabled ?? isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        leftIcon && <span className="w-4 h-4 flex items-center">{leftIcon}</span>
      )}
      {children}
      {!isLoading && rightIcon && (
        <span className="w-4 h-4 flex items-center">{rightIcon}</span>
      )}
    </button>
  );
}
