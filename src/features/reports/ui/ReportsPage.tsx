import { useCallback, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { DateRangePicker } from '@shared/ui/DateRangePicker';
import { EChart, SEVERITY, barSeries, baseCartesian, type ChartTheme } from '@shared/ui/chart';
import { Icon, Panel } from '@shared/ui/layout';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDuration, formatMoney, formatNumber } from '@shared/utils/format.utils';
import { formatIsoDate, lastDays, type DateRange } from '@shared/utils/date-range.utils';
import type { ReportData, ReportGranularity } from '@shared/models/admin.model';
import { downloadReportCsv, useReport } from '../libs/use-report';

const VIOLATION_LABELS: Record<string, string> = {
  VIOLATION_MINOR: 'Mức 1 · nhẹ',
  VIOLATION_MODERATE: 'Mức 2 · trung bình',
  VIOLATION_SEVERE: 'Mức 3 · nghiêm trọng',
  FRAUD_SUSPECTED: 'Nghi vấn gian lận',
};
const VIOLATION_COLORS: Record<string, string> = {
  VIOLATION_MINOR: SEVERITY.minor,
  VIOLATION_MODERATE: SEVERITY.moderate,
  VIOLATION_SEVERE: SEVERITY.severe,
  FRAUD_SUSPECTED: SEVERITY.severe,
};

const compact = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });

function bucketLabel(bucket: string, granularity: ReportGranularity): string {
  if (granularity === 'month') return `T${Number(bucket.slice(5, 7))}/${bucket.slice(2, 4)}`;
  if (granularity === 'week') return `Tuần ${formatIsoDate(bucket).slice(0, 5)}`;
  return formatIsoDate(bucket).slice(0, 5);
}

// ============================================================
// ReportsPage - "Báo cáo thống kê" (Admin)
// ============================================================
export function ReportsPage() {
  const [range, setRange] = useState<DateRange>(() => lastDays(30));
  const [granularity, setGranularity] = useState<ReportGranularity>('day');
  const { data, isLoading, isFetching, isError, error } = useReport(range.from, range.to, granularity);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <DateRangePicker value={range} onChange={setRange} maxDays={366} />
        <SegmentedControl
          value={granularity}
          onChange={setGranularity}
          options={[
            { value: 'day', label: 'Theo ngày' },
            { value: 'week', label: 'Theo tuần' },
            { value: 'month', label: 'Theo tháng' },
          ]}
        />
        <Button
          variant="secondary"
          className="ml-auto"
          leftIcon={<Icon name="chart" size={15} />}
          disabled={!data}
          onClick={() => data && downloadReportCsv(data, VIOLATION_LABELS)}
        >
          Xuất CSV
        </Button>
      </div>

      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : null} />
      {isLoading || !data ? (
        !isError && <p className="text-sm text-muted">Đang tổng hợp số liệu…</p>
      ) : (
        <div className={clsx('flex flex-col gap-5 transition-opacity', isFetching && 'opacity-70')}>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-subtle bg-subtle shadow-card md:grid-cols-3 xl:grid-cols-6 [&>*]:bg-surface">
            {[
              ['Doanh thu', formatMoney(data.totals.revenue)],
              ['Tiền nạp ví', formatMoney(data.totals.topup)],
              ['Lượt vào / ra', `${formatNumber(data.totals.entries)} / ${formatNumber(data.totals.exits)}`],
              ['Xe khác nhau', formatNumber(data.totals.uniqueVehicles)],
              ['Thời gian gửi TB', formatDuration(data.totals.avgDurationMinutes)],
              ['Vi phạm', formatNumber(data.totals.violations)],
            ].map(([label, value]) => (
              <div key={label} className="px-4 py-3.5">
                <p className="text-xs text-muted">{label}</p>
                <p className="mt-1 truncate text-lg font-bold text-main">{value}</p>
              </div>
            ))}
          </div>

          <RevenueChart report={data} />

          <div className="grid gap-5 lg:grid-cols-2">
            <ViolationsChart report={data} />
            <TrafficChart report={data} />
          </div>

          <Panel title="Bảng doanh thu" icon="book">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-subtle text-left text-xs text-muted">
                    <th className="py-2 pr-3 font-semibold">Kỳ</th>
                    <th className="py-2 pr-3 text-right font-semibold">Phí gửi xe</th>
                    <th className="py-2 pr-3 text-right font-semibold">Bán gói</th>
                    <th className="py-2 pr-3 text-right font-semibold">Tổng doanh thu</th>
                    <th className="py-2 text-right font-semibold">Nạp ví</th>
                  </tr>
                </thead>
                <tbody>
                  {data.revenue.map((r) => (
                    <tr key={r.bucket} className="border-b border-subtle tabular-nums last:border-0">
                      <td className="py-2 pr-3 text-body">{bucketLabel(r.bucket, granularity)}</td>
                      <td className="py-2 pr-3 text-right">{formatMoney(r.parkingFee)}</td>
                      <td className="py-2 pr-3 text-right">{formatMoney(r.packagePurchase)}</td>
                      <td className="py-2 pr-3 text-right font-semibold text-main">{formatMoney(r.parkingFee + r.packagePurchase)}</td>
                      <td className="py-2 text-right text-muted">{formatMoney(r.topup)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

function RevenueChart({ report }: { report: ReportData }) {
  const option = useCallback(
    (theme: ChartTheme) => {
      const base = baseCartesian(theme, report.revenue.map((r) => bucketLabel(r.bucket, report.granularity)), {
        legend: true,
        valueFormatter: (v) => (v === 0 ? '0' : compact.format(v)),
      });
      return {
        ...base,
        tooltip: { ...(base.tooltip as object), valueFormatter: (v: unknown) => formatMoney(Number(v)) },
        series: [
          barSeries(theme, 'Phí gửi xe', report.revenue.map((r) => r.parkingFee), theme.categorical[0], { stack: 'rev' }),
          barSeries(theme, 'Bán gói', report.revenue.map((r) => r.packagePurchase), theme.categorical[1], { stack: 'rev', top: true }),
        ],
      };
    },
    [report],
  );
  return (
    <Panel title="Doanh thu theo kỳ" icon="wallet">
      <EChart
        option={option}
        isEmpty={report.revenue.every((r) => r.parkingFee + r.packagePurchase === 0)}
        ariaLabel="Biểu đồ cột chồng doanh thu theo kỳ"
        className="h-[300px]"
      />
    </Panel>
  );
}

function ViolationsChart({ report }: { report: ReportData }) {
  const option = useCallback(
    (theme: ChartTheme) => {
      const rows = [...report.violationsByType].reverse();
      return {
        ...baseCartesian(theme, []),
        grid: { left: 4, right: 40, top: 8, bottom: 4, containLabel: true },
        tooltip: { ...(baseCartesian(theme, []).tooltip as object), valueFormatter: (v: unknown) => `${formatNumber(Number(v))} lượt` },
        xAxis: { type: 'value', minInterval: 1, axisLabel: { color: theme.textMuted, fontSize: 11 }, splitLine: { lineStyle: { color: theme.grid, type: 'dashed' } } },
        yAxis: {
          type: 'category',
          data: rows.map((v) => VIOLATION_LABELS[v.type] ?? v.type),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: theme.axis } },
          axisLabel: { color: theme.textMuted, fontSize: 12 },
        },
        series: [
          {
            type: 'bar',
            name: 'Số lượt',
            barMaxWidth: 22,
            data: rows.map((v) => ({ value: v.count, itemStyle: { color: VIOLATION_COLORS[v.type], borderRadius: [0, 4, 4, 0] } })),
            label: { show: true, position: 'right', color: theme.textMain, fontSize: 12, fontWeight: 600 },
          },
        ],
      };
    },
    [report],
  );
  return (
    <Panel title="Vi phạm theo loại" icon="flag">
      <EChart
        option={option}
        isEmpty={report.violationsByType.length === 0}
        emptyText="Không có vi phạm trong khoảng này"
        ariaLabel="Biểu đồ thanh ngang số vi phạm theo loại"
        className="h-[280px]"
      />
    </Panel>
  );
}

function TrafficChart({ report }: { report: ReportData }) {
  const option = useCallback(
    (theme: ChartTheme) => {
      const base = baseCartesian(theme, report.trafficByHour.map((h) => `${String(h.hour).padStart(2, '0')}h`), { legend: true });
      return {
        ...base,
        tooltip: { ...(base.tooltip as object), valueFormatter: (v: unknown) => `${formatNumber(Number(v))} lượt` },
        series: [
          { ...barSeries(theme, 'Lượt vào', report.trafficByHour.map((h) => h.entries), theme.categorical[0]), barGap: '15%' },
          barSeries(theme, 'Lượt ra', report.trafficByHour.map((h) => h.exits), theme.categorical[1]),
        ],
      };
    },
    [report],
  );
  return (
    <Panel title="Lưu lượng vào/ra theo giờ" icon="clock">
      <EChart
        option={option}
        isEmpty={report.trafficByHour.every((h) => h.entries + h.exits === 0)}
        emptyText="Chưa có lượt xe trong khoảng này"
        ariaLabel="Biểu đồ cột lượt xe vào và ra theo giờ trong ngày"
        className="h-[280px]"
      />
    </Panel>
  );
}
