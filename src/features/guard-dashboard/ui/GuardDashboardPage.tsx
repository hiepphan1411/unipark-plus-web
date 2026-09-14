import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { useTranslation } from '@shared/config/i18n';
import { Icon, Panel, StatCard, StatusBadge } from '@shared/ui/layout';
import type { DataGridColumn } from '@shared/ui/layout';
import { DataGrid } from '@shared/ui/layout';
import { ROUTES } from '@shared/constants/api.constants';
import { useQuery } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import type { RecentCheckin, RecentAlert, HourlyEntry, QuickStat } from '../libs/guard-dashboard.demo';

// ============================================================
// GuardDashboardPage — Tổng quan nhanh cho nhân viên trực (bảo vệ)
//
// Tiêu đề trang do AppShell dựng, màn hình chỉ trả về phần thân.
// ============================================================
export function GuardDashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ['guard-dashboard-stats'],
    queryFn: () => http.get<any>('/dashboard/guard'),
  });

  const stats = data || {};
  const DEMO_STATS: QuickStat = stats.quickStats || { vehiclesParked: 0, totalSlots: 0, slotsAvailable: 0, guestInLot: 0, pendingAlerts: 0 };
  const DEMO_HOURLY: HourlyEntry[] = stats.hourlyChart || [];
  const DEMO_CHECKINS: RecentCheckin[] = stats.recentCheckins || [];
  const DEMO_ALERTS: RecentAlert[] = stats.recentAlerts || [];

  const checkinColumns = useMemo<DataGridColumn<RecentCheckin>[]>(
    () => [
      {
        key: 'plate',
        header: t('guard.dashboard.plate'),
        accessor: (r) => r.plate,
        className: 'font-mono font-semibold',
      },
      {
        key: 'time',
        header: t('guard.dashboard.time'),
        accessor: (r) => r.time,
      },
      {
        key: 'type',
        header: t('common.status'),
        render: (r) => (
          <StatusBadge
            tone={r.type === 'guest' ? 'warning' : r.type === 'lecturer' ? 'success' : 'info'}
            size="sm"
          >
            {t(`roles.${r.type === 'guest' ? 'security' : r.type}`)}
          </StatusBadge>
        ),
      },
      {
        key: 'status',
        header: '',
        render: (r) =>
          r.status === 'manual' ? (
            <StatusBadge tone="warning" size="sm" dot>
              Thủ công
            </StatusBadge>
          ) : null,
      },
    ],
    [t],
  );

  const alertColumns = useMemo<DataGridColumn<RecentAlert>[]>(
    () => [
      {
        key: 'slot',
        header: t('guard.violation.slot'),
        accessor: (r) => r.slot,
        className: 'font-mono',
      },
      {
        key: 'level',
        header: t('guard.violation.level'),
        render: (r) => {
          const tone = r.level === 'severe' ? 'danger' : r.level === 'medium' ? 'warning' : 'success';
          const label =
            r.level === 'severe'
              ? t('guard.violation.levelSevere')
              : r.level === 'medium'
                ? t('guard.violation.levelMedium')
                : t('guard.violation.levelLight');
          return (
            <StatusBadge tone={tone} size="sm" dot>
              {label}
            </StatusBadge>
          );
        },
      },
      { key: 'time', header: t('guard.violation.time'), accessor: (r) => r.time },
      { key: 'plate', header: t('guard.dashboard.plate'), accessor: (r) => r.plate, className: 'font-mono' },
    ],
    [t],
  );

  // Tìm giá trị lớn nhất cho vẽ biểu đồ
  const maxHourly = Math.max(...DEMO_HOURLY.flatMap((h) => [h.entry, h.exit]), 1);

  if (isLoading) return <div className="p-8 text-center text-muted">Loading dashboard...</div>;
  if (error) return <div className="p-8 text-center text-danger">Failed to load dashboard</div>;

  return (
    <div className="flex flex-col gap-5">
      {/* Row 1: 4 stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon="car"
          label={t('guard.dashboard.vehiclesParked')}
          value={`${DEMO_STATS.vehiclesParked} / ${DEMO_STATS.totalSlots}`}
          tone="info"
        />
        <StatCard
          icon="pin"
          label={t('guard.dashboard.slotsAvailable')}
          value={DEMO_STATS.slotsAvailable}
          tone="success"
        />
        <StatCard
          icon="user"
          label={t('guard.dashboard.guestInLot')}
          value={DEMO_STATS.guestInLot}
          tone="warning"
        />
        <StatCard
          icon="bell"
          label={t('guard.dashboard.pendingAlerts')}
          value={DEMO_STATS.pendingAlerts}
          tone="danger"
          aside={
            DEMO_STATS.pendingAlerts > 0 ? (
              <button
                type="button"
                onClick={() => navigate(ROUTES.VIOLATION_ALERTS)}
                className="mt-1 text-xs font-semibold text-danger hover:underline"
              >
                {t('guard.dashboard.viewAll')} →
              </button>
            ) : undefined
          }
        />
      </div>

      {/* Row 2: biểu đồ + bảng check-in gần nhất */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Biểu đồ cột ngang: lượt ra/vào theo giờ */}
        <Panel title={t('guard.dashboard.hourlyChart')} icon="chart">
          <div className="flex flex-col gap-1.5">
            {DEMO_HOURLY.map((h) => (
              <HourlyBar key={h.hour} data={h} max={maxHourly} t={t} />
            ))}
          </div>
          <div className="mt-3 flex gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-4 rounded-sm bg-brand" />
              {t('guard.dashboard.entry')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-4 rounded-sm bg-info" />
              {t('guard.dashboard.exit')}
            </span>
          </div>
        </Panel>

        {/* Bảng 5 lượt check-in gần nhất */}
        <Panel title={t('guard.dashboard.recentCheckins')} icon="scan">
          <DataGrid
            columns={checkinColumns}
            data={DEMO_CHECKINS}
            rowKey={(r) => r.id}
            pageSize={0}
          />
        </Panel>
      </div>

      {/* Row 3: cảnh báo gần nhất chưa xử lý */}
      <Panel
        title={t('guard.dashboard.recentAlerts')}
        icon="alert"
        aside={
          <button
            type="button"
            onClick={() => navigate(ROUTES.VIOLATION_ALERTS)}
            className="text-xs font-semibold text-brand hover:underline"
          >
            {t('guard.dashboard.viewAll')} →
          </button>
        }
      >
        <DataGrid
          columns={alertColumns}
          data={DEMO_ALERTS}
          rowKey={(r) => r.id}
          pageSize={0}
          onRowClick={() => navigate(ROUTES.VIOLATION_ALERTS)}
        />
      </Panel>
    </div>
  );
}

// ============================================================
// HourlyBar — thanh biểu đồ ngang cho 1 giờ
// ============================================================
function HourlyBar({
  data,
  max,
  t,
}: {
  data: HourlyEntry;
  max: number;
  t: (key: string) => string;
}) {
  const entryPct = (data.entry / max) * 100;
  const exitPct = (data.exit / max) * 100;

  return (
    <div className="flex items-center gap-2">
      <span className="w-12 shrink-0 text-right text-xs font-medium text-muted">{data.hour}</span>
      <div className="flex flex-1 gap-1">
        <div
          className={clsx(
            'h-4 rounded-r-md bg-brand transition-[width] duration-700 ease-expo',
            entryPct === 0 && 'hidden',
          )}
          style={{ width: `${entryPct}%` }}
          title={`${t('guard.dashboard.entry')}: ${data.entry}`}
        />
        <div
          className={clsx(
            'h-4 rounded-r-md bg-info transition-[width] duration-700 ease-expo',
            exitPct === 0 && 'hidden',
          )}
          style={{ width: `${exitPct}%` }}
          title={`${t('guard.dashboard.exit')}: ${data.exit}`}
        />
      </div>
      <span className="w-16 shrink-0 text-right text-xs tabular-nums text-muted">
        {data.entry} / {data.exit}
      </span>
    </div>
  );
}
