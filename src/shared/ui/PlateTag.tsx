import { clsx } from 'clsx';

const SIZE = {
  sm: 'rounded-[6px] px-1.5 py-px text-[13px]',
  md: 'rounded-[7px] px-2 py-[2px] text-[15px]',
  lg: 'rounded-[9px] px-3 py-1 text-[22px]',
};

export function PlateTag({ plate, size = 'md', className }: { plate: string; size?: keyof typeof SIZE; className?: string }) {
  return (
    <span
      className={clsx(
        'inline-block border-[1.5px] border-black/80 bg-white leading-tight font-bold tracking-[0.04em] whitespace-nowrap text-black tabular-nums',
        SIZE[size],
        className,
      )}
    >
      {plate}
    </span>
  );
}
