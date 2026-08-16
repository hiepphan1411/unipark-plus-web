import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import { AlertCircle, Info } from 'lucide-react';
import { clsx } from 'clsx';

// ============================================================
// Input Component
// ============================================================
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightSlot, className, id, ...props }, ref) => {
    return (
      <div className="flex flex-col w-full" style={{ gap: '6px' }}>
        {label && (
          <label htmlFor={id} className="form-label">
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <span
              className="absolute left-3 pointer-events-none flex items-center"
              style={{ color: 'var(--color-text-muted)', width: '16px', height: '16px' }}
            >
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={id}
            className={clsx(
              'input-field',
              leftIcon && 'pl-10',
              rightSlot && 'pr-10',
              error && 'error',
              className
            )}
            {...props}
          />

          {rightSlot && (
            <span className="absolute right-3 flex items-center" style={{ color: 'var(--color-text-muted)' }}>
              {rightSlot}
            </span>
          )}
        </div>

        {error && (
          <p
            className="flex items-center gap-1.5 text-xs"
            style={{ color: 'var(--color-danger)' }}
            role="alert"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {error}
          </p>
        )}
        {!error && hint && (
          <p className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            <Info className="w-3.5 h-3.5 shrink-0" />
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
