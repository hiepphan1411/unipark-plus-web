import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '../utils/cn';
import { CONTROL } from './form/fields';

// ============================================================
// Input - ô nhập có nhãn, icon trái, phần phụ bên phải (nút hiện mật khẩu...) và dòng lỗi/gợi ý.
// Cùng dáng ô nhập iOS với TextInput (form/fields.tsx), chỉ thêm khung nhãn + icon.
// ============================================================
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightSlot, className, id, ...props }, ref) => {
    return (
      <div className="flex w-full flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="px-1 text-[13px] font-medium text-muted">
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3.5 flex h-[18px] w-[18px] items-center text-muted [&>svg]:h-full [&>svg]:w-full">
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={id}
            aria-invalid={!!error || undefined}
            className={cn(
              CONTROL,
              'h-11',
              leftIcon && 'pl-11',
              rightSlot && 'pr-11',
              error && 'outline-2 outline-danger/55 focus:outline-3 focus:outline-danger/35',
              className,
            )}
            {...props}
          />

          {rightSlot && <span className="absolute right-3 flex items-center text-muted">{rightSlot}</span>}
        </div>

        {error ? (
          <p className="px-1 text-[12.5px] font-medium text-danger" role="alert">
            {error}
          </p>
        ) : (
          hint && <p className="px-1 text-[12.5px] text-muted">{hint}</p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
