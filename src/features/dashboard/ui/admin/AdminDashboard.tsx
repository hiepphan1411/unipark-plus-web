import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { Panel } from '@shared/ui/layout';
import { ROUTES } from '@shared/constants/api.constants';
import { ROLE_LABELS, type UserRole } from '@shared/models/user.model';
import type { AdminDashboardDto, AdminDashboardParams } from '@shared/models/dashboard.model';
import { useAdminDashboard } from '../../libs/use-admin-dashboard';
import {
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  percentChange,
} from '../../libs/dashboard.format';
import { DashboardSkeleton, DashboardToolbar } from '../DashboardToolbar';
import { Kpi, KpiStrip } from '../KpiStrip';
import { RangeFilter, type DashboardPeriod } from './RangeFilter';
import {
  ReputationDistributionChart,
  RevenueChart,
  RevenueMix,
  TrafficChart,
  ViolationChart,
} from './AdminCharts';

function toParams(period: DashboardPeriod): AdminDashboardParams {
  return period.kind === 'preset' ? { days: period.days } : period.range;
}

// ============================================================
// AdminDashboard - vận hành, doanh thu và uy tín toàn hệ thống
// ============================================================
export function AdminDashboard() {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<DashboardPeriod>({ kind: 'preset', days: 7 });
  const { data, isLoading, isFetching, updatedAt, refetch, errorMessage } = useAdminDashboard(toParams(period));

  return (
    <div className="flex flex-col gap-5">
      <DashboardToolbar updatedAt={updatedAt} isFetching={isFetching} onRefresh={() => void refetch()}>
        <RangeFilter value={period} onChange={setPeriod} />
      </DashboardToolbar>

      {errorMessage && (
        <div className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger" role="alert">
          {errorMessage}
        </div>
      )}

      {isLoading || !data ? (
        !errorMessage && <DashboardSkeleton />
      ) : (
        <div className={clsx('flex flex-col gap-5 transition-opacity', isFetching && 'opacity-80')}>
          <div className="flex flex-col gap-3">
            <KpiStrip columns={4}>
              <Kpi
                label="Doanh thu"
                value={formatMoney(data.kpis.revenue.value)}
                icon="wallet"
                delta={percentChange(data.kpis.revenue.value, data.kpis.revenue.previous)}
                trend={data.revenueByDay.map((d) => d.parkingFee + d.packagePurchase)}
              />
              <Kpi
                label="Lượt xe vào"
                value={formatNumber(data.kpis.entries.value)}
                icon="car"
                tone="info"
                delta={percentChange(data.kpis.entries.value, data.kpis.entries.previous)}
                trend={data.trafficByDay.map((d) => d.entries)}
              />
              <Kpi
                label="Vi phạm"
                value={formatNumber(data.kpis.violations.value)}
                icon="flag"
                tone="warning"
                upIsGood={false}
                delta={percentChange(data.kpis.violations.value, data.kpis.violations.previous)}
                trend={data.violationsByDay.map((d) => d.minor + d.moderate + d.severe)}
              />
              <Kpi
                label="Khiếu nại đang mở"
                value={formatNumber(data.kpis.openComplaints)}
                icon="bell"
                tone={data.kpis.openComplaints > 0 ? 'danger' : 'success'}
                alert={data.kpis.openComplaints > 0}
                hint={data.kpis.openComplaints > 0 ? 'Bấm để xử lý' : 'Không có việc tồn đọng'}
                onClick={() => navigate(ROUTES.REPUTATION_COMPLAINTS)}
              />
            </KpiStrip>
            <KpiStrip columns={4}>
              <Kpi
                label="Doanh thu hôm nay / tháng"
                value={`${formatMoneyCompact(data.kpis.revenueToday)} / ${formatMoneyCompact(data.kpis.revenueMonth)}`}
                icon="zap"
                hint="Tháng tính từ ngày 1, giờ VN"
              />
              <Kpi
                label="Chỗ trống"
                value={`${formatNumber(data.kpis.slotsAvailable)} / ${formatNumber(data.kpis.totalSlots)}`}
                icon="pin"
                tone={data.kpis.slotsAvailable < data.kpis.totalSlots * 0.1 ? 'danger' : 'info'}
                hint={`${formatNumber(data.kpis.vehiclesParked)} xe đang gửi`}
              />
              <Kpi label="Thành viên SV/GV" value={formatNumber(data.kpis.members)} icon="users" tone="success" hint="Tài khoản đang hoạt động" />
              <Kpi
                label="Uy tín trung bình"
                value={`${data.kpis.avgReputation.toLocaleString('vi-VN')}/100`}
                icon="shield"
                hint="Xem sổ uy tín"
                onClick={() => navigate(ROUTES.REPUTATION_LEDGER)}
              />
            </KpiStrip>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <RevenueChart data={data.revenueByDay} />
            <RevenueMix data={data.revenueByDay} />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <TrafficChart data={data.trafficByDay} />
            <ViolationChart data={data.violationsByDay} />
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
            <ReputationDistributionChart data={data.reputationDistribution} />
            <LowReputationPanel users={data.lowReputationUsers} />
            <UsersByRolePanel roles={data.usersByRole} />
          </div>
        </div>
      )}
    </div>
  );
}

function LowReputationPanel({ users }: { users: AdminDashboardDto['lowReputationUsers'] }) {
  return (
    <Panel title="Điểm uy tín thấp nhất" icon="trendDown">
      {users.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">Chưa có thành viên.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-subtle">
          {users.map((user) => (
            <li key={user.id} className="flex items-center gap-3 py-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-body">
                {(user.fullName ?? user.email).slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-main">{user.fullName ?? user.email}</span>
                <span className="block truncate text-xs text-muted">
                  {ROLE_LABELS[user.role as UserRole] ?? user.role} · {user.email}
                </span>
              </span>
              <span
                className={clsx(
                  'rounded-full px-2 py-0.5 text-xs font-bold',
                  user.reputationPoint < 50 ? 'bg-danger/10 text-danger' : 'bg-warning/10 text-warning',
                )}
              >
                {user.reputationPoint}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function UsersByRolePanel({ roles }: { roles: AdminDashboardDto['usersByRole'] }) {
  const total = roles.reduce((sum, r) => sum + r.count, 0);
  return (
    <Panel title="Tài khoản theo vai trò" icon="users">
      <div className="mb-4">
        <p className="text-xs text-muted">Tổng tài khoản</p>
        <p className="mt-1 text-[28px] leading-none font-bold tracking-[-.02em] text-main">{formatNumber(total)}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {roles.map((role) => (
          <li key={role.role}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-body">{ROLE_LABELS[role.role as UserRole] ?? role.role}</span>
              <span className="font-semibold text-main">{formatNumber(role.count)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-accent">
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-700 ease-expo"
                style={{ width: `${total ? (role.count / total) * 100 : 0}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
