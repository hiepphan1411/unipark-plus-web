import { useMemo } from 'react';
import { clsx } from 'clsx';
import { useTranslation, formatCurrency } from '@shared/config/i18n';
import { useQuery } from '@tanstack/react-query';
import { Panel, DataGrid, StatCard, StatusBadge, Icon } from '@shared/ui/layout';
import type { DataGridColumn } from '@shared/ui/layout';
import { http } from '@shared/data-access/http.service';

// ============================================================
// AdminDashboardPage — Tổng quan cho Quản trị viên
// ============================================================
export function AdminDashboardPage() {
  const { t } = useTranslation();

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: () => http.get<any>('/dashboard/admin'),
  });

  const stats = data || {};
  const ADMIN_STATS = stats || {};
  const REVENUE_CHART = stats.revenueChart || [];
  const REVENUE_SOURCES = stats.revenueSources || [];
  const LOW_REPUTATION_USERS = stats.lowReputationUsers || [];

  const maxRevenue = Math.max(...REVENUE_CHART.map((c: any) => c.value), 1);
  const totalRevenueSource = REVENUE_SOURCES.reduce((acc: number, curr: any) => acc + curr.value, 0);

  const reputationColumns = useMemo<DataGridColumn<(typeof LOW_REPUTATION_USERS)[0]>[]>(
    () => [
      { key: 'name', header: t('admin.users.fullName'), accessor: (r) => r.name },
      {
        key: 'type',
        header: t('common.status'),
        render: (r) => (
          <StatusBadge tone={r.type === 'lecturer' ? 'success' : 'info'} size="sm">
            {t(`roles.${r.type}`)}
          </StatusBadge>
        ),
      },
      {
        key: 'score',
        header: t('admin.users.reputationPoint'),
        render: (r) => (
          <div className="flex items-center gap-2">
            <span className={clsx('font-semibold', r.score < 50 ? 'text-danger' : 'text-warning')}>
              {r.score}
            </span>
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-accent">
              <div
                className={clsx('h-full', r.score < 50 ? 'bg-danger' : 'bg-warning')}
                style={{ width: `${r.score}%` }}
              />
            </div>
          </div>
        ),
      },
    ],
    [t],
  );

  if (isLoading) return <div className="p-8 text-center text-muted">Loading dashboard...</div>;
  if (error) return <div className="p-8 text-center text-danger">Failed to load dashboard</div>;

  return (
    <div className="flex flex-col gap-5">
      {/* 5 StatCards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          icon="creditCard"
          label={t('admin.dashboard.revenueToday')}
          value={formatCurrency(ADMIN_STATS.revenueToday)}
          tone="brand"
        />
        <StatCard
          icon="barChart"
          label={t('admin.dashboard.revenueMonth')}
          value={formatCurrency(ADMIN_STATS.revenueMonth)}
          trend="up"
          trendLabel="+12.5%"
          tone="success"
        />
        <StatCard
          icon="activity"
          label={t('admin.dashboard.totalEntryExit')}
          value={ADMIN_STATS.totalEntriesExits}
          tone="info"
        />
        <StatCard
          icon="alert"
          label={t('admin.dashboard.violationRate')}
          value={`${ADMIN_STATS.violationRate}%`}
          trend="down"
          trendLabel="-0.5%"
          tone="warning"
        />
        <StatCard
          icon="camera"
          label={t('admin.dashboard.aiAccuracy')}
          value={`${ADMIN_STATS.aiAccuracy}%`}
          tone="brand"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* Biểu đồ doanh thu 7 ngày */}
        <Panel title={t('admin.dashboard.revenue7Days')} icon="barChart">
          <div className="mt-4 flex h-48 items-end gap-2 pb-2">
            {REVENUE_CHART.map((item, i) => {
              const pct = (item.value / maxRevenue) * 100;
              return (
                <div key={item.day} className="group relative flex flex-1 flex-col items-center justify-end gap-2" style={{ animationDelay: `${i * 50}ms` }}>
                  <div
                    className="w-full max-w-[40px] rounded-t-md bg-brand/80 transition-all duration-700 ease-expo group-hover:bg-brand animate-fade-in-up"
                    style={{ height: `${pct}%`, minHeight: '4px' }}
                  />
                  <span className="text-xs text-muted">{item.day}</span>
                  {/* Tooltip */}
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs font-semibold text-on-ink opacity-0 transition-opacity group-hover:opacity-100">
                    {formatCurrency(item.value)}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>

        {/* Phân bổ doanh thu */}
        <Panel title={t('admin.dashboard.revenueBreakdown')} icon="pieChart">
          <div className="flex flex-col justify-center gap-5 p-4">
            <div className="flex h-4 overflow-hidden rounded-full bg-accent">
              {REVENUE_SOURCES.map((src) => {
                const pct = (src.value / totalRevenueSource) * 100;
                return (
                  <div
                    key={src.label}
                    className={clsx('h-full transition-all duration-700 ease-expo', src.color)}
                    style={{ width: `${pct}%` }}
                    title={`${src.label}: ${formatCurrency(src.value)}`}
                  />
                );
              })}
            </div>
            <div className="flex flex-col gap-3">
              {REVENUE_SOURCES.map((src) => {
                const pct = (src.value / totalRevenueSource) * 100;
                return (
                  <div key={src.label} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted">
                      <span className={clsx('h-2.5 w-2.5 rounded-sm', src.color)} />
                      {src.label}
                    </span>
                    <span className="font-semibold text-body">
                      {formatCurrency(src.value)} <span className="text-xs text-muted">({pct.toFixed(1)}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </Panel>
      </div>

      {/* Uy tín thấp */}
      <Panel title={t('admin.dashboard.topLowReputation')} icon="users">
        <DataGrid
          columns={reputationColumns}
          data={LOW_REPUTATION_USERS}
          rowKey={(r: any) => r.id}
          pageSize={0}
        />
      </Panel>
    </div>
  );
}
