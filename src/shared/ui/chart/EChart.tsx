import { useEffect, useMemo, useRef } from 'react';
import * as echarts from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { EChartsCoreOption } from 'echarts/core';
import { clsx } from 'clsx';
import type { ChartTheme } from './chart-theme';
import { useChartTheme } from './use-chart-theme';

// Chỉ nạp các phần đang dùng để bundle gọn
echarts.use([
  BarChart,
  LineChart,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
  CanvasRenderer,
]);

interface EChartProps {
  /** Dựng option từ theme hiện tại - gọi lại mỗi khi đổi theme sáng/tối/màu nhấn */
  option: (theme: ChartTheme) => EChartsCoreOption;
  /** Mô tả ngắn cho trình đọc màn hình */
  ariaLabel: string;
  className?: string;
  /** true thì phủ trạng thái trống thay vì vẽ trục rỗng */
  isEmpty?: boolean;
  emptyText?: string;
}

// ============================================================
// EChart - bọc ECharts: tự co giãn theo khung, đổi màu theo theme, có trạng thái trống
// ============================================================
export function EChart({
  option,
  ariaLabel,
  className,
  isEmpty = false,
  emptyText = 'Chưa có dữ liệu trong khoảng thời gian này',
}: EChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const theme = useChartTheme();
  const resolved = useMemo(() => option(theme), [option, theme]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chartRef.current = chart;
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(el);
    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setOption(resolved, { notMerge: true });
  }, [resolved]);

  return (
    <div className={clsx('relative min-w-0', className)} role="img" aria-label={ariaLabel}>
      <div ref={containerRef} className={clsx('h-full w-full', isEmpty && 'opacity-30')} />
      {isEmpty && (
        <div className="absolute inset-0 grid place-items-center text-center text-xs text-muted">
          {emptyText}
        </div>
      )}
    </div>
  );
}
