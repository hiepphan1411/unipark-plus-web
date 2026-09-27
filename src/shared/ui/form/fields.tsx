import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { clsx } from 'clsx';

// Select tự vẽ nằm file riêng, re-export để các màn vẫn import chung từ fields
export { Select } from './Select';
export type { SelectChangeEvent } from './Select';

// ============================================================
// Ô nhập liệu dùng token theme - dùng cho mọi form mới (thay class .input-field cũ)
// ============================================================
const CONTROL =
  'w-full rounded-xl border bg-page px-3 text-sm text-main outline-none transition-colors duration-150 ' +
  'placeholder:text-muted focus:border-brand disabled:cursor-not-allowed disabled:opacity-60';

interface FieldProps {
  label?: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}

export function Field({ label, hint, error, required, htmlFor, className, children }: FieldProps) {
  return (
    <div className={clsx('flex min-w-0 flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-xs font-semibold text-main">
          {label}
          {required && <span className="text-danger"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <span className="text-xs text-danger" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="text-xs text-muted">{hint}</span>
      )}
    </div>
  );
}

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; suffix?: ReactNode };

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { className, invalid, suffix, ...props },
  ref,
) {
  if (!suffix) {
    return (
      <input ref={ref} {...props} className={clsx(CONTROL, 'h-10', invalid ? 'border-danger' : 'border-subtle', className)} />
    );
  }
  return (
    <div className="relative">
      <input
        ref={ref}
        {...props}
        className={clsx(CONTROL, 'h-10 pr-14', invalid ? 'border-danger' : 'border-subtle', className)}
      />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">{suffix}</span>
    </div>
  );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean };

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      {...props}
      className={clsx(CONTROL, 'resize-none py-2.5', invalid ? 'border-danger' : 'border-subtle', className)}
    />
  );
});

/** Ô tìm kiếm có icon kính lúp - dùng ở thanh lọc các màn danh sách */
export function SearchInput({ value, onChange, placeholder, className }: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={clsx('relative min-w-0', className)}>
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 fill-none stroke-current text-muted"
        strokeWidth={2}
        strokeLinecap="round"
      >
        <path d="M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={clsx(CONTROL, 'h-10 border-subtle bg-surface pl-9')}
      />
    </div>
  );
}
