import { CATEGORICAL } from './chart-palette';

export interface ChartTheme {
  isDark: boolean;
  categorical: readonly string[];
  surface: string;
  textMain: string;
  textMuted: string;
  grid: string;
  axis: string;
  tooltipBg: string;
  tooltipText: string;
}

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Theme có thể là hex hoặc rgba (Liquid Glass) - chỉ cần độ sáng để chọn bậc màu
function luminance(color: string): number {
  let r = 255;
  let g = 255;
  let b = 255;
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color);
  const rgb = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(color);
  if (hex) {
    const full = hex[1].length === 3 ? hex[1].replace(/./g, '$&$&') : hex[1];
    [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  } else if (rgb) {
    [r, g, b] = [rgb[1], rgb[2], rgb[3]].map(Number);
  }
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

// Đọc token của theme đang bật - chữ, lưới, trục đi theo theme; màu series theo bảng cố định
export function readChartTheme(): ChartTheme {
  const surface = cssVar('--color-bg-card') || '#ffffff';
  const isDark = luminance(surface) < 0.45;
  const textMain = cssVar('--color-text-main') || (isDark ? '#f1f5f9' : '#0f172a');
  const textMuted = cssVar('--color-text-muted') || '#64748b';
  const border = cssVar('--color-border-subtle') || '#e2e8f0';

  return {
    isDark,
    categorical: isDark ? CATEGORICAL.dark : CATEGORICAL.light,
    surface,
    textMain,
    textMuted,
    grid: border,
    axis: cssVar('--color-border-gray') || border,
    tooltipBg: cssVar('--up-ink') || '#0f172a',
    tooltipText: cssVar('--up-on-ink') || '#ffffff',
  };
}
