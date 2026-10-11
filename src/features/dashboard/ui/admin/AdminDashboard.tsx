import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { Panel } from '@shared/ui/layout';
import { Avatar } from '@shared/ui/Avatar';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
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
        <ErrorBanner message={errorMessage} />
      )}

      {isLoading || !data ? (
        !errorMessage && <DashboardSkeleton />
      ) : (
        <div className={clsx('flex flex-col gap-5 transition-opacity', isFetching && 'opacity-80')}>
          <div className="flex flex-col gap-3">
            <KpiStrip columns={4}>
              <Kpi
                featured
                label="Doanh thu"
                value={formatMoney(data.kpis.revenue.value)}
                delta={percentChange(data.kpis.revenue.value, data.kpis.revenue.previous)}
                trend={data.revenueByDay.map((d) => d.parkingFee + d.packagePurchase)}
              />
              <Kpi
                label="Lượt xe vào"
                value={formatNumber(data.kpis.entries.value)}
                tone="info"
                delta={percentChange(data.kpis.entries.value, data.kpis.entries.previous)}
                trend={data.trafficByDay.map((d) => d.entries)}
              />
              <Kpi
                label="Vi phạm"
                value={formatNumber(data.kpis.violations.value)}
                tone="warning"
                upIsGood={false}
                delta={percentChange(data.kpis.violations.value, data.kpis.violations.previous)}
                trend={data.violationsByDay.map((d) => d.minor + d.moderate + d.severe)}
              />
              <Kpi
                label="Khiếu nại đang mở"
                value={formatNumber(data.kpis.openComplaints)}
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
                hint="Tháng tính từ ngày 1, giờ VN"
              />
              <Kpi
                label="Chỗ trống"
                value={`${formatNumber(data.kpis.slotsAvailable)} / ${formatNumber(data.kpis.totalSlots)}`}
                tone={data.kpis.slotsAvailable < data.kpis.totalSlots * 0.1 ? 'danger' : 'info'}
                hint={`${formatNumber(data.kpis.vehiclesParked)} xe đang gửi`}
              />
              <Kpi label="Thành viên SV/GV" value={formatNumber(data.kpis.members)} tone="success" hint="Tài khoản đang hoạt động" />
              <Kpi
                label="Uy tín trung bình"
                value={`${data.kpis.avgReputation.toLocaleString('vi-VN')}/100`}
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
    <Panel title="Điểm uy tín thấp nhất">
      {users.length === 0 ? (
        <p className="py-8 text-center text-[15px] text-muted">Chưa có thành viên.</p>
      ) : (
        <ul className="-mx-1 flex flex-col">
          {users.map((user) => (
            <li key={user.id} className="flex items-center gap-3 border-b border-subtle px-1 py-2.5 last:border-0">
              <Avatar name={user.fullName ?? user.email} size={36} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[15px] font-medium tracking-[-.01em] text-main">{user.fullName ?? user.email}</span>
                  <Chip>{ROLE_LABELS[user.role as UserRole] ?? user.role}</Chip>
                </span>
                <span className="mt-0.5 block truncate text-[13px] text-muted">{user.email}</span>
              </span>
              <span
                className={clsx(
                  'min-w-10 rounded-full px-2.5 py-1 text-center text-[13px] font-bold tabular-nums',
                  user.reputationPoint < 50 ? 'bg-danger/12 text-danger' : 'bg-warning/15 text-warning',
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
    <Panel title="Tài khoản theo vai trò">
      <div className="mb-5">
        <p className="text-[13px] font-medium text-muted">Tổng tài khoản</p>
        <p className="mt-1 text-[30px] leading-none font-bold tracking-[-.03em] text-main tabular-nums">{formatNumber(total)}</p>
      </div>
      <ul className="flex flex-col gap-3.5">
        {roles.map((role) => (
          <li key={role.role}>
            <div className="mb-1.5 flex justify-between text-[14px]">
              <span className="text-body">{ROLE_LABELS[role.role as UserRole] ?? role.role}</span>
              <span className="font-semibold text-main tabular-nums">{formatNumber(role.count)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-main/[0.08]">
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
