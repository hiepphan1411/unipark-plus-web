import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge chưa biết các token tự khai trong index.css (rounded-card/field/sheet,
// shadow-card/raised/...) nên không coi chúng là trùng với rounded-full, shadow-none...
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ['card', 'sheet', 'field'],
      shadow: ['card', 'raised', 'popover', 'palette', 'thumb', 'glass'],
    },
  },
});

/** Ghép class có điều kiện + gỡ class trùng thuộc tính (class sau thắng) */
export function cn(...classes: ClassValue[]): string {
  return twMerge(clsx(classes));
}
