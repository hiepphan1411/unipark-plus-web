import { useCallback } from 'react';
import { Panel } from '@shared/ui/layout';
import {
  EChart,
  barSeries,
  baseCartesian,
  lineSeries,
  useChartTheme,
  type ChartTheme,
} from '@shared/ui/chart';
import type { AdminDashboardDto } from '@shared/models/dashboard.model';
import { revenueTooltip } from '@shared/utils/revenue-tooltip.utils';
import {
  formatDayLabel,
  formatMoney,
  formatMoneyCompact,
  formatNumber,
} from '../../libs/dashboard.format';

const CHART_HEIGHT = 'h-[280px]';

// ============================================================
// Doanh thu theo ngày - cột chồng: phí gửi xe + gói dịch vụ
// ============================================================
export function RevenueChart({ data }: { data: AdminDashboardDto['revenueByDay'] }) {
  const option = useCallback(
    (theme: ChartTheme) => ({
      ...baseCartesian(theme, data.map((d) => formatDayLabel(d.date)), {
        legend: true,
        valueFormatter: formatMoneyCompact,
      }),
      tooltip: {
        ...(baseCartesian(theme, []).tooltip as object),
        formatter: (params: unknown) => revenueTooltip(params, data.map((row) => ({ ...row, label: formatDayLabel(row.date) }))),
      },
      series: [
        barSeries(theme, 'Phí gửi xe', data.map((d) => d.parkingFee), theme.categorical[0], {
          stack: 'revenue',
        }),
        barSeries(theme, 'Gói dịch vụ', data.map((d) => d.packagePurchase), theme.categorical[1], {
          stack: 'revenue',
          top: true,
        }),
      ],
    }),
    [data],
  );
  const isEmpty = data.every((d) => d.parkingFee === 0 && d.packagePurchase === 0 && d.refund === 0);

  return (
    <Panel title="Thu trước hoàn theo ngày" className="lg:col-span-2">
      <EChart option={option} isEmpty={isEmpty} ariaLabel="Biểu đồ cột thu trước hoàn theo ngày" className={CHART_HEIGHT} />
    </Panel>
  );
}

// ============================================================
// Cơ cấu doanh thu - thanh chồng ngang 100% (thay cho donut, dễ so sánh hơn)
// ============================================================
export function RevenueMix({ data }: { data: AdminDashboardDto['revenueByDay'] }) {
  const theme = useChartTheme();
  const parts = [
    { label: 'Phí gửi xe', value: data.reduce((sum, d) => sum + d.parkingFee, 0), color: theme.categorical[0] },
    { label: 'Gói dịch vụ', value: data.reduce((sum, d) => sum + d.packagePurchase, 0), color: theme.categorical[1] },
  ];
  const total = parts.reduce((sum, p) => sum + p.value, 0);

  return (
    <Panel title="Cơ cấu thu trước hoàn">
      <div className="flex flex-col gap-5">
        <div>
          <p className="text-[13px] font-medium text-muted">Tổng trong kỳ</p>
          <p className="mt-1 text-[30px] leading-none font-bold tracking-[-.03em] text-main tabular-nums">
            {formatMoney(total)}
          </p>
        </div>

        <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-main/[0.08]">
          {total > 0 &&
            parts.map((part) => (
              <span
                key={part.label}
                className="h-full transition-[width] duration-700 ease-expo first:rounded-l-full last:rounded-r-full"
                // Bề rộng theo tỉ lệ + màu từ bảng chart - giá trị động, không diễn đạt bằng class được
                style={{ width: `${(part.value / total) * 100}%`, backgroundColor: part.color }}
              />
            ))}
        </div>

        <ul className="flex flex-col gap-3">
          {parts.map((part) => (
            <li key={part.label} className="flex items-center gap-2.5 text-[15px]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: part.color }} />
              <span className="min-w-0 flex-1 truncate text-body">{part.label}</span>
              <span className="font-semibold text-main tabular-nums">{formatMoney(part.value)}</span>
              <span className="w-12 text-right text-[13px] text-muted tabular-nums">
                {total > 0 ? `${Math.round((part.value / total) * 100)}%` : '–'}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

// ============================================================
// Lượt ra/vào theo ngày - 2 đường
// ============================================================
export function TrafficChart({ data }: { data: AdminDashboardDto['trafficByDay'] }) {
  const option = useCallback(
    (theme: ChartTheme) => {
      const base = baseCartesian(theme, data.map((d) => formatDayLabel(d.date)), { legend: true });
      return {
        ...base,
        tooltip: {
          ...(base.tooltip as object),
          axisPointer: { type: 'line', lineStyle: { color: theme.axis } },
          valueFormatter: (value: unknown) => `${formatNumber(Number(value))} lượt`,
        },
        xAxis: { ...(base.xAxis as object), boundaryGap: false },
        series: [
          lineSeries('Lượt vào', data.map((d) => d.entries), theme.categorical[0], true),
          lineSeries('Lượt ra', data.map((d) => d.exits), theme.categorical[1]),
        ],
      };
    },
    [data],
  );
  const isEmpty = data.every((d) => d.entries === 0 && d.exits === 0);

  return (
    <Panel title="Lượt xe ra/vào">
      <EChart option={option} isEmpty={isEmpty} ariaLabel="Biểu đồ đường lượt xe ra vào theo ngày" className={CHART_HEIGHT} />
    </Panel>
  );
}

// ============================================================
// Vi phạm theo ngày - cột chồng theo mức, màu trạng thái + nhãn chữ trong legend
// ============================================================
export function ViolationChart({ data }: { data: AdminDashboardDto['violationsByDay'] }) {
  const option = useCallback(
    (theme: ChartTheme) => ({
      ...baseCartesian(theme, data.map((d) => formatDayLabel(d.date)), { legend: true }),
      series: [
        barSeries(theme, 'Mức nhẹ', data.map((d) => d.minor), theme.severity.minor, { stack: 'v' }),
        barSeries(theme, 'Mức trung bình', data.map((d) => d.moderate), theme.severity.moderate, { stack: 'v' }),
        barSeries(theme, 'Mức nghiêm trọng', data.map((d) => d.severe), theme.severity.severe, {
          stack: 'v',
          top: true,
        }),
      ],
    }),
    [data],
  );
  const isEmpty = data.every((d) => d.minor + d.moderate + d.severe === 0);

  return (
    <Panel title="Vi phạm theo mức độ">
      <EChart
        option={option}
        isEmpty={isEmpty}
        emptyText="Không có vi phạm nào trong kỳ"
        ariaLabel="Biểu đồ cột chồng số vi phạm theo mức độ mỗi ngày"
        className={CHART_HEIGHT}
      />
    </Panel>
  );
}

// ============================================================
// Phân bố điểm uy tín SV/GV theo 4 nhóm nhãn
// ============================================================
export function ReputationDistributionChart({
  data,
}: {
  data: AdminDashboardDto['reputationDistribution'];
}) {
  const option = useCallback(
    (theme: ChartTheme) => ({
      ...baseCartesian(theme, data.map((d) => d.label)),
      tooltip: {
        ...(baseCartesian(theme, []).tooltip as object),
        valueFormatter: (value: unknown) => `${formatNumber(Number(value))} người`,
      },
      series: [
        {
          ...barSeries(theme, 'Số người', data.map((d) => d.count), theme.categorical[0]),
          barMaxWidth: 44,
          label: { show: true, position: 'top', color: theme.textMain, fontSize: 12, fontWeight: 600 },
        },
      ],
    }),
    [data],
  );
  const isEmpty = data.every((d) => d.count === 0);

  return (
    <Panel title="Phân bố điểm uy tín">
      <EChart option={option} isEmpty={isEmpty} ariaLabel="Biểu đồ cột số người theo nhóm điểm uy tín" className={CHART_HEIGHT} />
    </Panel>
  );
}
