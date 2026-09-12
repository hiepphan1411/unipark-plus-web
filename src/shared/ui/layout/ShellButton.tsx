import type { ButtonHTMLAttributes } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';

// ============================================================
// ShellButton - nút hành động ở header của AppShell.
//
// Khác với shared/ui/Button (dùng class .btn cho form): nút này cao 42px,
// bo xl và bám token shell (surface/ink) để ăn nhập với PillNav + CommandBar.
// ============================================================
interface ShellButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: IconName;
  variant?: 'surface' | 'ink';
}

export function ShellButton({
  icon,
  variant = 'surface',
  children,
  className,
  ...props
}: ShellButtonProps) {
  return (
    <button
      type="button"
      className={clsx(
        'flex h-[42px] items-center gap-[7px] rounded-xl text-sm font-semibold',
        'transition-all duration-200 hover:-translate-y-px',
        variant === 'ink'
          ? 'bg-ink px-[18px] text-on-ink hover:bg-ink-soft hover:shadow-lift-ink'
          : 'border border-subtle bg-surface px-4 text-body hover:border-strong hover:shadow-lift',
        className
      )}
      {...props}
    >
      {icon && <Icon name={icon} size={17} strokeWidth={variant === 'ink' ? 2 : 1.8} />}
      {children}
    </button>
  );
}
