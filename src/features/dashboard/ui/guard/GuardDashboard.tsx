import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { Icon, Panel } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import type { ChipTone } from '@shared/ui/Chip';
import { EmptyState, List, ListItem } from '@shared/ui/List';
import { PlateTag } from '@shared/ui/PlateTag';
import { EChart, barSeries, baseCartesian, type ChartTheme } from '@shared/ui/chart';
import { ROUTES } from '@shared/constants/api.constants';
import { reputationHub } from '@shared/services/reputation-hub';
import type { GuardDashboardDto } from '@shared/models/dashboard.model';
import { useGuardDashboard } from '../../libs/use-guard-dashboard';
import { formatClock, formatNumber } from '../../libs/dashboard.format';
import { DashboardSkeleton, DashboardToolbar } from '../DashboardToolbar';
import { Kpi, KpiStrip } from '../KpiStrip';

const LEVEL_LABEL: Record<string, { label: string; tone: ChipTone }> = {
  VIOLATION_MINOR: { label: 'Nhẹ', tone: 'warning' },
  VIOLATION_MODERATE: { label: 'Trung bình', tone: 'warning' },
  VIOLATION_SEVERE: { label: 'Nghiêm trọng', tone: 'danger' },
};

// ============================================================
// GuardDashboard - màn trực ca của bảo vệ
// ============================================================
export function GuardDashboard() {
  const navigate = useNavigate();
  const { data, isLoading, isFetching, updatedAt, refetch, errorMessage } = useGuardDashboard();
  const [isLive, setIsLive] = useState(false);

  useEffect(() => reputationHub.onStatus(setIsLive), []);

  return (
    <div className="flex flex-col gap-5">
      <DashboardToolbar updatedAt={updatedAt} isFetching={isFetching} onRefresh={() => void refetch()}>
        <span className="flex h-9 items-center gap-2 rounded-full bg-surface px-3.5 text-[13px] text-muted shadow-card">
          <span className={clsx('h-2 w-2 rounded-full', isLive ? 'animate-status-pulse bg-success' : 'bg-faint')} />
          <span className={clsx('font-medium', isLive ? 'text-main' : 'text-muted')}>
            {isLive ? 'Vi phạm mới hiện ngay lập tức' : 'Mất kết nối realtime'}
          </span>
          <span className="hidden sm:inline">lượt xe tự làm mới mỗi 30 giây</span>
        </span>
      </DashboardToolbar>

      <ErrorBanner message={errorMessage} />

      {isLoading || !data ? (
        !errorMessage && <DashboardSkeleton />
      ) : (
        <>
          <KpiStrip columns={5}>
            <Kpi
              featured
              label="Chỗ trống"
              value={`${formatNumber(data.kpis.slotsAvailable)} / ${formatNumber(data.kpis.totalSlots)}`}
              tone={data.kpis.slotsAvailable < data.kpis.totalSlots * 0.1 ? 'danger' : 'brand'}
              hint={`${formatNumber(data.kpis.vehiclesParked)} xe đang trong bãi`}
            />
            <Kpi
              label="Lượt vào hôm nay"
              value={formatNumber(data.kpis.entriesToday)}
              tone="info"
              trend={data.hourlyTraffic.map((h) => h.entries)}
            />
            <Kpi
              label="Lượt ra hôm nay"
              value={formatNumber(data.kpis.exitsToday)}
              tone="info"
              trend={data.hourlyTraffic.map((h) => h.exits)}
            />
            <Kpi
              label="Chờ xác nhận"
              value={formatNumber(data.kpis.pendingReviews)}
              tone={data.kpis.pendingReviews > 0 ? 'danger' : 'success'}
              alert={data.kpis.pendingReviews > 0}
              hint={data.kpis.pendingReviews > 0 ? 'Bấm để xử lý ngay' : 'Không có việc tồn đọng'}
              onClick={() => navigate(ROUTES.REPUTATION_COMPLAINTS)}
            />
            <Kpi label="Khách chờ vào" value={formatNumber(data.kpis.guestsWaiting)} tone="warning" hint="Đã đăng ký, chưa vào bãi" />
          </KpiStrip>

          <div className="grid gap-5 lg:grid-cols-3">
            <HourlyTrafficChart data={data.hourlyTraffic} />
            <PendingReviewsPanel
              reviews={data.pendingReviews}
              onOpen={() => navigate(ROUTES.REPUTATION_COMPLAINTS)}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <RecentSessionsPanel sessions={data.recentSessions} />
            <QuickActionsPanel onNavigate={navigate} />
          </div>
        </>
      )}
    </div>
  );
}

function HourlyTrafficChart({ data }: { data: GuardDashboardDto['hourlyTraffic'] }) {
  const option = useCallback(
    (theme: ChartTheme) => {
      const base = baseCartesian(theme, data.map((d) => `${String(d.hour).padStart(2, '0')}h`), { legend: true });
      return {
        ...base,
        tooltip: {
          ...(base.tooltip as object),
          valueFormatter: (value: unknown) => `${formatNumber(Number(value))} lượt`,
        },
        series: [
          { ...barSeries(theme, 'Lượt vào', data.map((d) => d.entries), theme.categorical[0]), barGap: '15%' },
          barSeries(theme, 'Lượt ra', data.map((d) => d.exits), theme.categorical[1]),
        ],
      };
    },
    [data],
  );
  const isEmpty = data.every((d) => d.entries === 0 && d.exits === 0);

  return (
    <Panel title="Lượt ra/vào theo giờ hôm nay" className="lg:col-span-2">
      <EChart
        option={option}
        isEmpty={isEmpty}
        emptyText="Hôm nay chưa có lượt xe nào"
        ariaLabel="Biểu đồ cột lượt xe vào và ra theo từng giờ hôm nay"
        className="h-[300px]"
      />
    </Panel>
  );
}

function PendingReviewsPanel({
  reviews,
  onOpen,
}: {
  reviews: GuardDashboardDto['pendingReviews'];
  onOpen: () => void;
}) {
  return (
    <Panel
      title="Vi phạm chờ xác nhận"
      aside={
        <button type="button" onClick={onOpen} className="text-[14px] font-medium text-brand hover:opacity-70">
          Xem tất cả
        </button>
      }
    >
      {reviews.length === 0 ? (
        <EmptyState
          icon={<Icon name="check" size={28} strokeWidth={2.2} className="text-success" />}
          title="Không có vi phạm chờ xử lý"
          description="Vi phạm mới từ camera sẽ hiện ở đây ngay lập tức."
        />
      ) : (
        <List>
          {reviews.map((review) => {
            const level = LEVEL_LABEL[review.eventType];
            return (
              <ListItem
                key={review.id}
                onClick={onOpen}
                leading={
                  review.evidenceUrl ? (
                    <img src={review.evidenceUrl} alt="" className="h-11 w-16 rounded-[10px] object-cover" />
                  ) : (
                    <span className="grid h-11 w-16 place-items-center rounded-[10px] bg-accent text-muted">
                      <Icon name="scan" size={18} />
                    </span>
                  )
                }
                title={review.userName ?? 'Chưa rõ chủ xe'}
                subtitle={`${review.source === 'SYSTEM_REVIEW' ? 'AI phát hiện' : 'Người dùng khiếu nại'}, lúc ${formatClock(review.submittedAt)}`}
                trailing={level && <Chip tone={level.tone}>{level.label}</Chip>}
              />
            );
          })}
        </List>
      )}
    </Panel>
  );
}

function RecentSessionsPanel({ sessions }: { sessions: GuardDashboardDto['recentSessions'] }) {
  return (
    <Panel title="Lượt gửi xe gần nhất" className="lg:col-span-2">
      {sessions.length === 0 ? (
        <EmptyState title="Chưa có lượt gửi xe nào" />
      ) : (
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[480px] text-[14.5px]">
            <thead>
              <tr className="border-b border-subtle text-left text-[13px] text-muted">
                <th className="px-1 pb-2.5 font-medium">Biển số</th>
                <th className="px-1 pb-2.5 font-medium">Giờ vào</th>
                <th className="px-1 pb-2.5 font-medium">Giờ ra</th>
                <th className="px-1 pb-2.5 text-right font-medium">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => {
                const inLot = session.status === 'checked_in';
                return (
                  <tr key={session.id} className="border-b border-subtle last:border-0">
                    <td className="px-1 py-3">
                      <PlateTag plate={session.plate} />
                    </td>
                    <td className="px-1 py-3 text-body tabular-nums">{formatClock(session.entryTime)}</td>
                    <td className="px-1 py-3 text-body tabular-nums">{session.exitTime ? formatClock(session.exitTime) : '–'}</td>
                    <td className="px-1 py-3 text-right">
                      <Chip tone={inLot ? 'info' : 'neutral'}>{inLot ? 'Trong bãi' : 'Đã ra'}</Chip>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

const QUICK_ACTIONS: { icon: IconName; title: string; desc: string; route: string }[] = [
  { icon: 'scan', title: 'Vào/Ra bãi theo cổng', desc: 'Xác nhận check-in/check-out, sửa biển số khi AI nhận diện sai', route: ROUTES.GATE_MONITOR },
  { icon: 'flag', title: 'Khiếu nại uy tín', desc: 'Xác nhận vi phạm, xử lý khiếu nại', route: ROUTES.REPUTATION_COMPLAINTS },
  { icon: 'card', title: 'Thẻ RFID', desc: 'Gán/hủy thẻ cho tài khoản', route: ROUTES.RFID_CARD_MANAGE },
];

function QuickActionsPanel({ onNavigate }: { onNavigate: (route: string) => void }) {
  return (
    <Panel title="Thao tác nhanh">
      <List>
        {QUICK_ACTIONS.map((action) => (
          <ListItem
            key={action.route}
            onClick={() => onNavigate(action.route)}
            leading={<Icon name={action.icon} size={22} strokeWidth={1.8} className="text-brand" />}
            title={action.title}
            subtitle={action.desc}
            wrap
            chevron
          />
        ))}
      </List>
    </Panel>
  );
}
