import { clsx } from 'clsx';

export function AccentPattern({ variant = 'rings', className }: { variant?: 'rings' | 'waves'; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 360 220"
      preserveAspectRatio="xMidYMid slice"
      className={clsx('pointer-events-none absolute inset-0 -z-10 h-full w-full', className)}
    >
      {variant === 'rings' ? (
        <>
          <circle cx={330} cy={-6} r={150} style={{ fill: 'var(--up-brand-deep)' }} opacity={0.22} />
          <circle cx={-10} cy={250} r={110} style={{ fill: 'var(--color-on-primary)' }} opacity={0.07} />
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <circle
              key={index}
              cx={330}
              cy={-6}
              r={58 + index * 26}
              style={{ stroke: 'var(--color-on-primary)' }}
              strokeOpacity={0.13}
              strokeWidth={1}
              fill="none"
            />
          ))}
        </>
      ) : (
        <>
          <circle cx={360} cy={230} r={150} style={{ fill: 'var(--up-brand-deep)' }} opacity={0.2} />
          {[0, 1, 2, 3, 4, 5, 6].map((index) => {
            const y = 120 + index * 16;
            return (
              <path
                key={index}
                d={`M -20 ${y} C 70 ${y - 46}, 150 ${y + 34}, 230 ${y - 10} S 340 ${y - 40}, 390 ${y - 6}`}
                style={{ stroke: 'var(--color-on-primary)' }}
                strokeOpacity={0.12}
                strokeWidth={1}
                fill="none"
              />
            );
          })}
        </>
      )}
    </svg>
  );
}
