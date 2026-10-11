import { CATEGORICAL, SEVERITY } from './chart-palette';
import type { SeverityColors } from './chart-palette';

export interface ChartTheme {
  isDark: boolean;
  categorical: readonly string[];
  severity: SeverityColors;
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

// Đọc token của chế độ đang bật - chữ, lưới, trục đi theo theme; màu series theo bảng cố định
export function readChartTheme(): ChartTheme {
  const isDark = document.documentElement.classList.contains('dark');
  const surface = cssVar('--color-bg-card') || (isDark ? '#1c1c1e' : '#ffffff');
  const border = cssVar('--color-border-subtle') || 'rgba(60, 60, 67, 0.13)';

  return {
    isDark,
    categorical: isDark ? CATEGORICAL.dark : CATEGORICAL.light,
    severity: isDark ? SEVERITY.dark : SEVERITY.light,
    surface,
    textMain: cssVar('--color-text-main') || (isDark ? '#ffffff' : '#000000'),
    textMuted: cssVar('--color-text-muted') || '#8e8e93',
    grid: border,
    axis: cssVar('--color-border-gray') || border,
    tooltipBg: cssVar('--up-ink') || '#1c1c1e',
    tooltipText: cssVar('--up-on-ink') || '#ffffff',
  };
}
