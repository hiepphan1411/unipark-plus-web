import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { Icon, Panel } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import { EChart, barSeries, baseCartesian, type ChartTheme } from '@shared/ui/chart';
import { ROUTES } from '@shared/constants/api.constants';
import { reputationHub } from '@shared/services/reputation-hub';
import type { GuardDashboardDto } from '@shared/models/dashboard.model';
import { useGuardDashboard } from '../../libs/use-guard-dashboard';
import { formatClock, formatNumber } from '../../libs/dashboard.format';
import { DashboardSkeleton, DashboardToolbar } from '../DashboardToolbar';
import { Kpi, KpiStrip } from '../KpiStrip';

const LEVEL_LABEL: Record<string, { label: string; tone: string }> = {
  VIOLATION_MINOR: { label: 'Mức 1', tone: 'bg-warning/10 text-warning' },
  VIOLATION_MODERATE: { label: 'Mức 2', tone: 'bg-warning/15 text-warning' },
  VIOLATION_SEVERE: { label: 'Mức 3', tone: 'bg-danger/10 text-danger' },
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
        <span className="flex items-center gap-2 rounded-xl border border-subtle bg-surface px-3 py-2 text-xs text-muted">
          <span className={clsx('h-2 w-2 rounded-full', isLive ? 'animate-status-pulse bg-success' : 'bg-strong')} />
          {isLive ? 'Vi phạm mới hiện ngay lập tức' : 'Mất kết nối realtime'} · lượt xe tự làm mới 30 giây
        </span>
      </DashboardToolbar>

      {errorMessage && (
        <div className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger" role="alert">
          {errorMessage}
        </div>
      )}

      {isLoading || !data ? (
        !errorMessage && <DashboardSkeleton />
      ) : (
        <>
          <KpiStrip columns={5}>
            <Kpi
              label="Chỗ trống"
              value={`${formatNumber(data.kpis.slotsAvailable)} / ${formatNumber(data.kpis.totalSlots)}`}
              icon="pin"
              tone={data.kpis.slotsAvailable < data.kpis.totalSlots * 0.1 ? 'danger' : 'brand'}
              hint={`${formatNumber(data.kpis.vehiclesParked)} xe đang trong bãi`}
            />
            <Kpi
              label="Lượt vào hôm nay"
              value={formatNumber(data.kpis.entriesToday)}
              icon="car"
              tone="info"
              trend={data.hourlyTraffic.map((h) => h.entries)}
            />
            <Kpi
              label="Lượt ra hôm nay"
              value={formatNumber(data.kpis.exitsToday)}
              icon="logout"
              tone="info"
              trend={data.hourlyTraffic.map((h) => h.exits)}
            />
            <Kpi
              label="Chờ xác nhận"
              value={formatNumber(data.kpis.pendingReviews)}
              icon="flag"
              tone={data.kpis.pendingReviews > 0 ? 'danger' : 'success'}
              alert={data.kpis.pendingReviews > 0}
              hint={data.kpis.pendingReviews > 0 ? 'Bấm để xử lý ngay' : 'Không có việc tồn đọng'}
              onClick={() => navigate(ROUTES.REPUTATION_COMPLAINTS)}
            />
            <Kpi label="Khách chờ vào" value={formatNumber(data.kpis.guestsWaiting)} icon="user" tone="warning" hint="Đã đăng ký, chưa vào bãi" />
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
    <Panel title="Lượt ra/vào theo giờ hôm nay" icon="clock" className="lg:col-span-2">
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
      icon="flag"
      aside={
        <button type="button" onClick={onOpen} className="text-xs font-semibold text-brand hover:underline">
          Xem tất cả
        </button>
      }
    >
      {reviews.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Icon name="check" size={22} className="text-success" />
          <p className="text-sm font-semibold text-main">Không có vi phạm chờ xử lý</p>
          <p className="text-xs text-muted">Vi phạm mới từ camera sẽ hiện ở đây ngay lập tức.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {reviews.map((review) => {
            const level = LEVEL_LABEL[review.eventType];
            return (
              <li key={review.id}>
                <button
                  type="button"
                  onClick={onOpen}
                  className="flex w-full items-center gap-3 rounded-xl border border-subtle p-2 text-left transition-colors hover:border-strong hover:bg-accent"
                >
                  {review.evidenceUrl ? (
                    <img src={review.evidenceUrl} alt="" className="h-11 w-16 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="grid h-11 w-16 shrink-0 place-items-center rounded-lg bg-accent text-muted">
                      <Icon name="scan" size={16} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-main">
                      {review.userName ?? 'Chưa rõ chủ xe'}
                    </span>
                    <span className="block text-xs text-muted">
                      {review.source === 'SYSTEM_REVIEW' ? 'AI phát hiện' : 'Người dùng khiếu nại'} ·{' '}
                      {formatClock(review.submittedAt)}
                    </span>
                  </span>
                  {level && (
                    <span className={clsx('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', level.tone)}>
                      {level.label}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function RecentSessionsPanel({ sessions }: { sessions: GuardDashboardDto['recentSessions'] }) {
  return (
    <Panel title="Lượt gửi xe gần nhất" icon="ticket" className="lg:col-span-2">
      {sessions.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">Chưa có lượt gửi xe nào.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-subtle text-left text-xs text-muted">
                <th className="py-2 pr-3 font-semibold">Biển số</th>
                <th className="py-2 pr-3 font-semibold">Giờ vào</th>
                <th className="py-2 pr-3 font-semibold">Giờ ra</th>
                <th className="py-2 text-right font-semibold">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => {
                const inLot = session.status === 'checked_in';
                return (
                  <tr key={session.id} className="border-b border-subtle last:border-0">
                    <td className="py-2.5 pr-3 font-semibold tracking-wide text-main">{session.plate}</td>
                    <td className="py-2.5 pr-3 text-body">{formatClock(session.entryTime)}</td>
                    <td className="py-2.5 pr-3 text-body">{session.exitTime ? formatClock(session.exitTime) : '–'}</td>
                    <td className="py-2.5 text-right">
                      <span
                        className={clsx(
                          'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                          inLot ? 'bg-info/10 text-info' : 'bg-accent text-muted',
                        )}
                      >
                        {inLot ? 'Trong bãi' : 'Đã ra'}
                      </span>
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
    <Panel title="Thao tác nhanh" icon="zap">
      <div className="flex flex-col gap-2.5">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.route}
            type="button"
            onClick={() => onNavigate(action.route)}
            className="flex items-center gap-3 rounded-xl border border-subtle bg-accent p-3 text-left transition-all duration-200 ease-expo hover:-translate-y-px hover:border-brand hover:bg-surface hover:shadow-lift"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-subtle bg-surface text-brand">
              <Icon name={action.icon} size={18} strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-main">{action.title}</span>
              <span className="block truncate text-xs text-muted">{action.desc}</span>
            </span>
            <Icon name="chevronRight" size={16} className="shrink-0 text-muted" />
          </button>
        ))}
      </div>
    </Panel>
  );
}
