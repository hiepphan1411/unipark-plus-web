import type { EChartsCoreOption } from 'echarts/core';
import type { ChartTheme } from './chart-theme';

// ============================================================
// Khung option dùng chung: lưới vạch tóc, tooltip nền ink bo 12px, legend chấm tròn phía trên, 1 trục Y
// ============================================================
export function baseCartesian(
  theme: ChartTheme,
  categories: string[],
  opts: { valueFormatter?: (value: number) => string; legend?: boolean } = {},
): EChartsCoreOption {
  return {
    animationDuration: 500,
    animationEasing: 'cubicOut',
    textStyle: { fontFamily: 'inherit' },
    grid: { left: 4, right: 12, top: opts.legend ? 40 : 16, bottom: 4, containLabel: true },
    legend: opts.legend
      ? {
          top: 0,
          left: 0,
          icon: 'circle',
          itemWidth: 8,
          itemHeight: 8,
          itemGap: 18,
          textStyle: { color: theme.textMuted, fontSize: 12.5 },
        }
      : undefined,
    tooltip: {
      trigger: 'axis',
      backgroundColor: theme.tooltipBg,
      borderWidth: 0,
      padding: [9, 13],
      extraCssText: 'border-radius:12px;box-shadow:0 10px 30px -8px rgba(0,0,0,.35);',
      textStyle: { color: theme.tooltipText, fontSize: 12.5 },
      axisPointer: {
        type: 'shadow',
        shadowStyle: { color: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)' },
      },
      valueFormatter: opts.valueFormatter
        ? (value: unknown) => opts.valueFormatter!(Number(value))
        : undefined,
    },
    xAxis: {
      type: 'category',
      data: categories,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: theme.axis } },
      axisLabel: { color: theme.textMuted, fontSize: 11, hideOverlap: true },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitNumber: 4,
      axisLabel: {
        color: theme.textMuted,
        fontSize: 11,
        formatter: opts.valueFormatter
          ? (value: number) => opts.valueFormatter!(value)
          : undefined,
      },
      splitLine: { lineStyle: { color: theme.grid } },
    },
  };
}

// Cột mảnh, bo 6px đầu cột kiểu biểu đồ app Sức khoẻ, khe 1px giữa các đoạn chồng
export function barSeries(
  theme: ChartTheme,
  name: string,
  data: number[],
  color: string,
  opts: { stack?: string; top?: boolean } = {},
) {
  return {
    name,
    type: 'bar',
    data,
    stack: opts.stack,
    barMaxWidth: 22,
    itemStyle: {
      color,
      borderColor: theme.surface,
      borderWidth: opts.stack ? 1 : 0,
      borderRadius: opts.stack && !opts.top ? 0 : [6, 6, 0, 0],
    },
    emphasis: { focus: 'series' },
  };
}

export function lineSeries(name: string, data: number[], color: string, area = false) {
  return {
    name,
    type: 'line',
    data,
    smooth: 0.3,
    symbol: 'circle',
    symbolSize: 8,
    showSymbol: false,
    lineStyle: { width: 2.5, color },
    itemStyle: { color },
    areaStyle: area ? { color, opacity: 0.1 } : undefined,
    emphasis: { focus: 'series' },
  };
}
