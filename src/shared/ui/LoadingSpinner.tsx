import { clsx } from 'clsx';

// ============================================================
// LoadingSpinner Component
// ============================================================
interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fullScreen?: boolean;
  label?: string;
  className?: string;
}

const SIZE_MAP = {
  sm: { wh: 16, border: 2 },
  md: { wh: 32, border: 2 },
  lg: { wh: 48, border: 3 },
  xl: { wh: 64, border: 4 },
};

export function LoadingSpinner({
  size = 'md',
  fullScreen = false,
  label,
  className,
}: LoadingSpinnerProps) {
  const { wh, border } = SIZE_MAP[size];

  const spinner = (
    <div className={clsx('flex flex-col items-center gap-3', className)}>
      <div
        className="rounded-full animate-spin"
        style={{
          width: wh,
          height: wh,
          border: `${border}px solid var(--color-primary-alpha)`,
          borderTopColor: 'var(--color-primary)',
        }}
        role="status"
        aria-label={label ?? 'Đang tải...'}
      />
      {label && (
        <p
          className="text-sm animate-pulse"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {label}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div
        className="fixed inset-0 flex items-center justify-center z-50"
        style={{ background: 'var(--color-bg-page)' }}
      >
        {spinner}
      </div>
    );
  }

  return spinner;
}

// ============================================================
// PageLoader - full screen with dual ring animation
// ============================================================
export function PageLoader() {
  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: 'var(--color-bg-page)' }}
    >
      <div className="flex flex-col items-center gap-4">
        <div className="relative" style={{ width: 56, height: 56 }}>
          {/* Outer ring */}
          <div
            className="absolute inset-0 rounded-full animate-spin"
            style={{
              border: '3px solid var(--color-primary-alpha)',
              borderTopColor: 'var(--color-primary)',
            }}
          />
          {/* Inner ring */}
          <div
            className="absolute rounded-full animate-spin"
            style={{
              inset: 8,
              border: '2px solid var(--color-primary-alpha)',
              borderTopColor: 'var(--color-primary)',
              opacity: 0.6,
              animationDirection: 'reverse',
              animationDuration: '0.65s',
            }}
          />
        </div>
        <div className="text-center">
          <p
            className="font-semibold text-base"
            style={{ color: 'var(--color-primary)' }}
          >
            UniPark Plus
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Đang tải...
          </p>
        </div>
      </div>
    </div>
  );
}
