import { useId } from 'react';
import { clsx } from 'clsx';

// ============================================================
// Logo UniPark+ vẽ bằng SVG, tô bằng biến màu của theme nên tự đổi theo màu nhấn - cùng hình
// với LogoMark/LogoWordmark bên mobile (shared/ui/Logo.tsx).
// ============================================================
export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  const gradientId = `${useId()}-hex`;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden className={clsx('shrink-0', className)}>
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: 'var(--color-primary)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--up-brand-base)' }} />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="31" style={{ fill: 'var(--color-primary)' }} opacity={0.12} />
      <polygon points="60,18 92,36 92,72 60,90 28,72 28,36" fill={`url(#${gradientId})`} />
      <path
        d="M 44 36 V 60 C 44 68.84 51.16 76 60 76 C 68.84 76 76 68.84 76 60 V 48 H 64 V 60 C 64 62.21 62.21 64 60 64 C 57.79 64 56 62.21 56 60 V 36 H 44 Z"
        fill="#ffffff"
      />
      <path
        d="M 60 36 H 70 C 74.42 36 78 39.58 78 44 C 78 48.42 74.42 52 70 52 H 60 V 36 Z"
        style={{ fill: 'var(--up-brand-tint)' }}
      />
      <g transform="translate(76, 18)">
        <circle cx="10" cy="10" r="10" style={{ fill: 'var(--up-brand-tint)' }} />
        <path
          d="M 10 5 V 15 M 5 10 H 15"
          style={{ stroke: 'var(--up-brand-deep)' }}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function LogoWordmark({ size = 36, tagline, className }: { size?: number; tagline?: string; className?: string }) {
  return (
    <div className={clsx('flex items-center gap-2.5', className)}>
      <LogoMark size={size} />
      <div className="min-w-0">
        <p className="leading-none font-extrabold tracking-[-.04em] text-main" style={{ fontSize: size * 0.5 }}>
          UniPark<span className="text-brand">+</span>
        </p>
        {tagline && <p className="mt-1 truncate text-[11px] font-semibold text-muted">{tagline}</p>}
      </div>
    </div>
  );
}
