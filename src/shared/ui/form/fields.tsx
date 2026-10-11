import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { clsx } from 'clsx';
import { cn } from '../../utils/cn';

// Select tự vẽ nằm file riêng, re-export để các màn vẫn import chung từ fields
export { Select } from './Select';
export type { SelectChangeEvent } from './Select';

// ============================================================
// Ô nhập liệu kiểu iOS - dùng cho mọi form mới (thay class .input-field cũ).
// Nền lấy từ utility `field` (index.css): trong thẻ là xám trong mờ, trên nền trang là viên trắng.
// Vòng focus vẽ bằng outline trong suốt luôn có sẵn (bám bo góc, không đè box-shadow của nền),
// focus chỉ đổi màu. Ghép class bằng cn() để INVALID/className thắng CONTROL khi trùng thuộc tính.
// ============================================================
export const CONTROL =
  'field w-full rounded-field border-0 px-3.5 text-[15px] text-main ' +
  'outline-3 outline-offset-0 outline-solid outline-transparent focus:outline-brand/30 ' +
  'transition-[background-color,outline-color] duration-150 placeholder:text-muted ' +
  'disabled:cursor-not-allowed disabled:opacity-55';

const INVALID = 'outline-2 outline-danger/55 focus:outline-3 focus:outline-danger/35';

const control = (...classes: (string | false | undefined)[]) => cn(CONTROL, ...classes);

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
        <label htmlFor={htmlFor} className="px-1 text-[13px] font-medium text-muted">
          {label}
          {required && <span className="text-danger"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <span className="px-1 text-[12.5px] font-medium text-danger" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="px-1 text-[12.5px] leading-snug text-muted">{hint}</span>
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
    return <input ref={ref} {...props} className={control('h-10', invalid && INVALID, className)} />;
  }
  return (
    <div className="relative">
      <input ref={ref} {...props} className={control('h-10 pr-14', invalid && INVALID, className)} />
      <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[13px] text-muted">
        {suffix}
      </span>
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
      className={control('resize-none py-2.5 leading-relaxed', invalid && INVALID, className)}
    />
  );
});

/** Ô tìm kiếm có icon kính lúp - dùng ở thanh lọc các màn danh sách */
export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
}: {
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
        className="pointer-events-none absolute top-1/2 left-3.5 h-[17px] w-[17px] -translate-y-1/2 fill-none stroke-current text-muted"
        strokeWidth={2.1}
        strokeLinecap="round"
      >
        <path d="M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={control('h-10 pr-4 pl-10')}
      />
    </div>
  );
}
