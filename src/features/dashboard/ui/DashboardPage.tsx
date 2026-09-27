import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { useDashboard } from '../libs/use-dashboard';
import { Icon, Panel } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import { LoadingSpinner } from '@shared/ui/LoadingSpinner';
import { ROLE_LABELS, ROLE_COLORS } from '@shared/models/user.model';
import { ROUTES } from '@shared/constants/api.constants';

// ============================================================
// DashboardPage - nội dung màn Tổng quan.
//
// Tiêu đề trang, nav và nút hành động do AppShell dựng (khai trong
// src/app/navigation.tsx), màn hình chỉ trả về phần thân.
// ============================================================
export function DashboardPage() {
  const { user, isMeLoading } = useDashboard();
  const navigate = useNavigate();

  if (isMeLoading && !user) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" label="Đang tải thông tin..." />
      </div>
    );
  }

  const roleBadge = user?.role ? ROLE_COLORS[user.role] : 'badge-info';
  const roleLabel = user?.role ? ROLE_LABELS[user.role] : 'Không xác định';

  return (
    <div className="flex flex-col gap-5">
      {/* Banner chào mừng */}
      <Panel className="relative flex items-center justify-between gap-4 overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 right-0 h-full w-48 opacity-10
                     [background:radial-gradient(circle_at_80%_50%,var(--color-primary),transparent_65%)]"
        />
        <div>
          <p className="mb-1 text-sm text-muted">Xin chào!</p>
          <h2 className="mb-2 text-xl font-bold tracking-[-.02em] text-main">
            {user?.fullName ?? user?.email?.split('@')[0] ?? 'Người dùng'}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`badge ${roleBadge}`}>{roleLabel}</span>
            {user?.reputationPoint !== undefined && (
              <span className="badge badge-warning">{user.reputationPoint} điểm uy tín</span>
            )}
          </div>
        </div>
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-subtle bg-brand-soft text-brand">
          <Icon name="user" size={28} strokeWidth={1.5} />
        </span>
      </Panel>

      <div className="grid gap-5 md:grid-cols-3">
        {/* Thông tin tài khoản */}
        <Panel title="Thông tin tài khoản" icon="user" className="md:col-span-2">
          <dl className="flex flex-col">
            <InfoRow icon="cmd" label="Email" value={user?.email ?? '--'} />
            <InfoRow icon="bell" label="Điện thoại" value={user?.phoneNumber ?? 'Chưa cập nhật'} />
            <InfoRow icon="shield" label="Vai trò" value={roleLabel} />
            <InfoRow
              icon="clock"
              label="Ngày tham gia"
              value={
                user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('vi-VN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  : '--'
              }
            />
          </dl>
        </Panel>

        {/* Thống kê nhanh */}
        <Panel title="Thống kê nhanh" icon="chart">
          <div className="flex flex-col gap-4">
            <StatBar label="Điểm uy tín" value={user?.reputationPoint ?? 0} max={100} tone="success" />
            {/* TODO: cần GET /parking-session/stats để thay 2 số liệu mẫu dưới đây */}
            <StatBar label="Lần sử dụng" value={24} max={50} tone="info" />
            <StatBar label="Đánh giá tốt" value={18} max={24} tone="warning" />
          </div>
        </Panel>
      </div>

      {/* Truy cập nhanh */}
      <Panel title="Truy cập nhanh" icon="zap">
        <div className="grid gap-3 sm:grid-cols-2">
          {QUICK_LINKS.map((link) => (
            <button
              key={link.route}
              type="button"
              onClick={() => navigate(link.route)}
              className="flex items-center gap-3 rounded-xl border border-subtle bg-accent p-3.5 text-left
                         transition-all duration-200 ease-expo hover:-translate-y-px hover:border-brand
                         hover:bg-surface hover:shadow-lift"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-subtle bg-surface text-brand">
                <Icon name={link.icon} size={18} strokeWidth={1.8} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-main">{link.title}</span>
                <span className="block truncate text-xs text-muted">{link.desc}</span>
              </span>
              <Icon name="chevronRight" size={16} className="shrink-0 text-muted" />
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}

// ============================================================
// Sub-components
// ============================================================
function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-subtle py-2.5 last:border-0">
      <Icon name={icon} size={16} strokeWidth={1.8} className="shrink-0 text-brand" />
      <dt className="w-28 shrink-0 text-xs text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 truncate text-sm font-medium text-body">{value}</dd>
    </div>
  );
}

const STAT_TONES = {
  success: 'bg-success',
  info: 'bg-info',
  warning: 'bg-warning',
} as const;

function StatBar({
  label,
  value,
  max,
  tone,
}: {
  label: string;
  value: number;
  max: number;
  tone: keyof typeof STAT_TONES;
}) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-xs">
        <span className="text-muted">{label}</span>
        <span className="font-semibold text-main">
          {value}/{max}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
        <div
          className={clsx('h-full rounded-full transition-[width] duration-700 ease-expo', STAT_TONES[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

interface QuickLinkItem {
  icon: IconName;
  title: string;
  desc: string;
  route: string;
}

const QUICK_LINKS: QuickLinkItem[] = [
  {
    icon: 'scan',
    title: 'Vào/Ra bãi theo cổng',
    desc: 'Xem ảnh camera vào/ra realtime, xác nhận check-in/check-out',
    route: ROUTES.GATE_MONITOR,
  },
  {
    icon: 'pin',
    title: 'Tìm bãi đỗ',
    desc: 'Xem chỗ trống theo thời gian thực',
    route: ROUTES.EXPLORE,
  },
  {
    icon: 'car',
    title: 'Xe của tôi',
    desc: 'Quản lý phương tiện đã khai báo',
    route: ROUTES.FLEET,
  },
  {
    icon: 'bell',
    title: 'Thông báo',
    desc: 'Cảnh báo phiên đỗ và thanh toán',
    route: ROUTES.ALERTS,
  },
];
