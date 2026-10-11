import { clsx } from 'clsx';
import { LogoMark } from './Logo';

// ============================================================
// Spinner kiểu iOS: 8 vạch mờ dần quay theo bước (giống UIActivityIndicatorView),
// ăn currentColor nên đặt trong nút nào cũng đúng màu chữ của nút đó.
// ============================================================
export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="status"
      aria-label="Đang tải"
      className={clsx('shrink-0 animate-[spin_0.8s_steps(8)_infinite]', className)}
    >
      {Array.from({ length: 8 }, (_, i) => (
        <line
          key={i}
          x1="12"
          y1="3.2"
          x2="12"
          y2="7.4"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          opacity={0.18 + (i / 7) * 0.82}
          transform={`rotate(${i * 45 - 315} 12 12)`}
        />
      ))}
    </svg>
  );
}

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fullScreen?: boolean;
  label?: string;
  className?: string;
}

const SIZE_MAP = { sm: 16, md: 24, lg: 32, xl: 40 };

export function LoadingSpinner({ size = 'md', fullScreen = false, label, className }: LoadingSpinnerProps) {
  const spinner = (
    <div className={clsx('flex flex-col items-center gap-3 text-muted', className)}>
      <Spinner size={SIZE_MAP[size]} />
      {label && <p className="text-sm">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return <div className="fixed inset-0 z-50 flex items-center justify-center bg-page">{spinner}</div>;
  }
  return spinner;
}

// ============================================================
// PageLoader - màn chờ khi khởi động: logo + spinner, nền theo chế độ sáng/tối
// ============================================================
export function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page">
      <div className="flex animate-fade-in flex-col items-center gap-5">
        <LogoMark size={64} />
        <Spinner size={22} className="text-muted" />
      </div>
    </div>
  );
}
