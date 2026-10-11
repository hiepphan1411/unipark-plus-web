import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { useDashboard } from '../libs/use-dashboard';
import { Icon, Panel } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import { AccentPattern } from '@shared/ui/AccentPattern';
import { initialsOf } from '@shared/ui/Avatar';
import { LoadingSpinner } from '@shared/ui/LoadingSpinner';
import { ROLE_LABELS } from '@shared/models/user.model';
import { ROUTES } from '@shared/constants/api.constants';

// ============================================================
// MemberOverview - Tổng quan cho SV/GV (Admin/Bảo vệ có dashboard riêng)
// ============================================================
export function MemberOverview() {
  const { user, isMeLoading } = useDashboard();
  const navigate = useNavigate();

  if (isMeLoading && !user) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" label="Đang tải thông tin..." />
      </div>
    );
  }

  const roleLabel = user?.role ? ROLE_LABELS[user.role] : 'Không xác định';
  const displayName = user?.fullName ?? user?.email?.split('@')[0] ?? 'Người dùng';

  return (
    <div className="flex flex-col gap-5">
      {/* Thẻ chào nền màu nhấn + hoa văn vòng tròn - như thẻ tổng quan đầu trang chủ bên mobile */}
      <section className="relative isolate flex items-center justify-between gap-5 overflow-hidden rounded-card bg-brand p-6 text-on-brand dark:bg-brand-dark">
        <AccentPattern />
        <div className="min-w-0">
          <p className="text-[15px] font-medium text-on-brand/80">Xin chào,</p>
          <h2 className="mt-0.5 truncate text-[28px] leading-tight font-bold tracking-[-.03em]">{displayName}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-on-brand/20 px-2.5 py-1 text-[12.5px] font-semibold">{roleLabel}</span>
            {user?.reputationPoint !== undefined && (
              <span className="rounded-full bg-on-brand/20 px-2.5 py-1 text-[12.5px] font-semibold tabular-nums">
                {user.reputationPoint} điểm uy tín
              </span>
            )}
          </div>
        </div>
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-on-brand/20 text-[24px] font-semibold tracking-[-.02em]">
          {initialsOf(displayName)}
        </span>
      </section>

      <div className="grid gap-5 md:grid-cols-3">
        {/* Thông tin tài khoản */}
        <Panel title="Thông tin tài khoản" className="md:col-span-2">
          <dl className="flex flex-col">
            <InfoRow label="Email" value={user?.email ?? '--'} />
            <InfoRow label="Điện thoại" value={user?.phoneNumber ?? 'Chưa cập nhật'} />
            <InfoRow label="Vai trò" value={roleLabel} />
            <InfoRow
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
        <Panel title="Thống kê nhanh">
          <div className="flex flex-col gap-4">
            <StatBar label="Điểm uy tín" value={user?.reputationPoint ?? 0} max={100} tone="success" />
            {/* TODO: cần GET /parking-session/stats để thay 2 số liệu mẫu dưới đây */}
            <StatBar label="Lần sử dụng" value={24} max={50} tone="info" />
            <StatBar label="Đánh giá tốt" value={18} max={24} tone="warning" />
          </div>
        </Panel>
      </div>

      {/* Truy cập nhanh */}
      <Panel title="Truy cập nhanh">
        <div className="grid gap-2.5 sm:grid-cols-2">
          {QUICK_LINKS.map((link) => (
            <button
              key={link.route}
              type="button"
              onClick={() => navigate(link.route)}
              className="flex items-center gap-3.5 rounded-[18px] bg-main/[0.035] px-4 py-3.5 text-left
                         transition-[background-color,transform] duration-200 ease-expo hover:bg-main/[0.06] active:scale-[.985]"
            >
              <Icon name={link.icon} size={22} strokeWidth={1.8} className="shrink-0 text-brand" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium tracking-[-.012em] text-main">{link.title}</span>
                <span className="mt-0.5 block truncate text-[13px] text-muted">{link.desc}</span>
              </span>
              <Icon name="chevronRight" size={16} strokeWidth={2.3} className="shrink-0 text-faint" />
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
/** Dòng kiểu Cài đặt iOS: nhãn bên trái, giá trị màu phụ canh phải */
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-4 border-b border-subtle py-3 last:border-0">
      <dt className="shrink-0 text-[15px] text-main">{label}</dt>
      <dd className="min-w-0 flex-1 truncate text-right text-[15px] text-muted">{value}</dd>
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
      <div className="mb-1.5 flex justify-between text-[14px]">
        <span className="text-body">{label}</span>
        <span className="font-semibold text-main tabular-nums">
          {value}/{max}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-main/[0.08]">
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
    desc: 'Xác nhận check-in/check-out, sửa biển số khi AI nhận diện sai',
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
