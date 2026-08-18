import { useNavigate } from 'react-router-dom';
import {
  LogOut,
  User,
  ParkingSquare,
  ScanLine,
  Shield,
  Star,
  Mail,
  Phone,
  Clock,
  ChevronRight,
  Bell,
  Settings,
  Leaf,
} from 'lucide-react';
import { useDashboard } from '../libs/use-dashboard';
import { LoadingSpinner } from '@shared/ui/LoadingSpinner';
import { ROLE_LABELS, ROLE_COLORS } from '@shared/models/user.model';
import { useThemeStore } from '@shared/store/theme.store';
import { ROUTES } from '@shared/constants/api.constants';

// ============================================================
// DashboardPage Component
// ============================================================
export function DashboardPage() {
  const { user, isMeLoading, handleLogout } = useDashboard();
  const { themeId: _themeId } = useThemeStore(); // ensure re-render on theme change
  const navigate = useNavigate();

  if (isMeLoading && !user) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: 'var(--color-bg-page)' }}
      >
        <LoadingSpinner size="lg" label="Đang tải thông tin..." />
      </div>
    );
  }

  const roleBadge = user?.role ? ROLE_COLORS[user.role] : 'badge-info';
  const roleLabel = user?.role ? ROLE_LABELS[user.role] : 'Không xác định';
  const joinDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    : '--';

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg-page)' }}>
      {/* Header / Navbar */}
      <header
        className="sticky top-0 z-30"
        style={{
          background: 'var(--color-bg-card)',
          borderBottom: '1px solid var(--color-border-subtle)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div className="max-w-6xl mx-auto px-6 py-3.5 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'var(--color-primary)' }}
            >
              <Leaf className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
            <span className="font-bold text-base" style={{ color: 'var(--color-text-main)' }}>UniPark Plus</span>
          </div>

          {/* Nav actions */}
          <div className="flex items-center gap-1.5">
            <button
              id="dashboard-notification-btn"
              type="button"
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
              style={{ color: 'var(--color-text-muted)' }}
              aria-label="Thông báo"
              onMouseOver={(e) => { e.currentTarget.style.background = 'var(--color-bg-accent)'; e.currentTarget.style.color = 'var(--color-text-main)'; }}
              onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-text-muted)'; }}
            >
              <Bell className="w-4 h-4" />
            </button>
            <button
              id="dashboard-settings-btn"
              type="button"
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
              style={{ color: 'var(--color-text-muted)' }}
              aria-label="Cài đặt"
              onMouseOver={(e) => { e.currentTarget.style.background = 'var(--color-bg-accent)'; e.currentTarget.style.color = 'var(--color-text-main)'; }}
              onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-text-muted)'; }}
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              id="dashboard-logout-btn"
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{ color: 'var(--color-danger)', border: '1px solid transparent' }}
              onMouseOver={(e) => { e.currentTarget.style.background = 'var(--color-danger-alpha)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.2)'; }}
              onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-6">
        {/* Welcome Banner */}
        <div
          className="p-5 mb-5 animate-fade-in-up flex items-center justify-between gap-4 overflow-hidden relative"
          style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border-subtle)',
            borderRadius: '16px',
          }}
        >
          <div
            className="absolute right-0 top-0 w-48 h-full opacity-5 pointer-events-none"
            style={{ background: 'radial-gradient(circle at 80% 50%, var(--color-primary), transparent 65%)' }}
          />
          <div>
            <p className="text-sm mb-1" style={{ color: 'var(--color-text-muted)' }}>Xin chào!</p>
            <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text-main)' }}>
              {user?.fullName ?? user?.email?.split('@')[0] ?? 'Người dùng'}
            </h2>
            <div className="flex items-center gap-2">
              <span className={`badge ${roleBadge}`}>
                <Shield className="w-3 h-3" />
                {roleLabel}
              </span>
              {user?.reputationPoint !== undefined && (
                <span className="badge badge-warning">
                  <Star className="w-3 h-3" />
                  {user.reputationPoint} điểm
                </span>
              )}
            </div>
          </div>
          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: 'var(--color-primary-alpha)',
              border: '1px solid var(--color-primary-alpha)',
            }}
          >
            <User className="w-7 h-7" style={{ color: 'var(--color-primary)' }} strokeWidth={1.5} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
          {/* User Info Card */}
          <div
            className="p-5 md:col-span-2 animate-fade-in-up animation-delay-100"
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border-subtle)',
              borderRadius: '16px',
            }}
          >
            <h2
              className="font-semibold mb-4 flex items-center gap-2 text-sm"
              style={{ color: 'var(--color-text-main)' }}
            >
              <User className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
              Thông tin tài khoản
            </h2>
            <div className="space-y-3">
              <InfoRow
                icon={<Mail className="w-4 h-4" />}
                label="Email"
                value={user?.email ?? '--'}
              />
              <InfoRow
                icon={<Phone className="w-4 h-4" />}
                label="Điện thoại"
                value={user?.phoneNumber ?? 'Chưa cập nhật'}
              />
              <InfoRow
                icon={<Shield className="w-4 h-4" />}
                label="Vai trò"
                value={roleLabel}
              />
              <InfoRow
                icon={<Clock className="w-4 h-4" />}
                label="Ngày tham gia"
                value={joinDate}
              />
            </div>
          </div>

          {/* Quick Stats */}
          <div
            className="p-5 animate-fade-in-up animation-delay-200"
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border-subtle)',
              borderRadius: '16px',
            }}
          >
            <h2
              className="font-semibold mb-4 flex items-center gap-2 text-sm"
              style={{ color: 'var(--color-text-main)' }}
            >
              <Star className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
              Thống kê nhanh
            </h2>
            <div className="space-y-4">
              <StatItem label="Điểm uy tín" value={user?.reputationPoint ?? 0} max={100} color="#10b981" />
              <StatItem label="Lần sử dụng" value={24} max={50} color="#6366f1" />
              <StatItem label="Đánh giá tốt" value={18} max={24} color="#f59e0b" />
            </div>
          </div>
        </div>

        {/* Quick Access */}
        <div
          className="p-5 animate-fade-in-up animation-delay-300"
          style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border-subtle)',
            borderRadius: '16px',
          }}
        >
          <h2
            className="font-semibold mb-4 text-sm"
            style={{ color: 'var(--color-text-main)' }}
          >Truy cập nhanh</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {QUICK_LINKS.map((link) => (
              <QuickLink
                key={link.id}
                {...link}
                onClick={link.route ? () => navigate(link.route!) : undefined}
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

// ============================================================
// Sub-components
// ============================================================
function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div
      className="flex items-center gap-3 py-2.5 last:border-0"
      style={{ borderBottom: '1px solid var(--color-border-subtle)' }}
    >
      <span className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary)' }}>{icon}</span>
      <span className="text-xs w-28 shrink-0" style={{ color: 'var(--color-text-muted)' }}>{label}</span>
      <span className="text-sm font-medium" style={{ color: 'var(--color-text-body)' }}>{value}</span>
    </div>
  );
}

function StatItem({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span style={{ color: 'var(--color-text-muted)' }}>{label}</span>
        <span className="font-semibold" style={{ color: 'var(--color-text-main)' }}>
          {value}/{max}
        </span>
      </div>
      <div
        className="h-1.5 rounded-full overflow-hidden"
        style={{ background: 'var(--color-border-subtle)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

interface QuickLinkItem {
  id: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  color: string;
  route?: string;
}

function QuickLink({
  id,
  icon,
  title,
  desc,
  color,
  onClick,
}: QuickLinkItem & { onClick?: () => void }) {
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className="flex items-center gap-3 p-3.5 rounded-xl text-left transition-all"
      style={{
        background: 'var(--color-bg-accent)',
        border: '1px solid var(--color-border-subtle)',
        cursor: onClick ? 'pointer' : 'default',
        opacity: onClick ? 1 : 0.6,
      }}
      onMouseOver={(e) => { if (!onClick) return; e.currentTarget.style.borderColor = color; e.currentTarget.style.background = 'var(--color-bg-card)'; }}
      onMouseOut={(e) => { if (!onClick) return; e.currentTarget.style.borderColor = 'var(--color-border-subtle)'; e.currentTarget.style.background = 'var(--color-bg-accent)'; }}
    >
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: `${color}15`, border: `1px solid ${color}25` }}
      >
        <span style={{ color }}>{icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text-main)' }}>{title}</p>
        <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }}>{desc}</p>
      </div>
      <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
    </button>
  );
}


const QUICK_LINKS: QuickLinkItem[] = [
  {
    id: 'qlink-manual-checkin',
    icon: <ScanLine className="w-5 h-5" />,
    title: 'Xác nhận vào bãi thủ công',
    desc: 'Đối chiếu biển số khi luồng tự động thất bại',
    color: '#8b5cf6',
    route: ROUTES.VEHICLE_CHECKIN,
  },
  {
    id: 'qlink-parking',
    icon: <ParkingSquare className="w-4 h-4" />,
    title: 'Đặt chỗ đỗ xe',
    desc: 'Tìm và đặt chỗ trống',
    color: 'var(--color-primary)',
  },
  {
    id: 'qlink-history',
    icon: <Clock className="w-5 h-5" />,
    title: 'Lịch sử sử dụng',
    desc: 'Xem các lần ra vào xe',
    color: '#10b981',
  },
  {
    id: 'qlink-profile',
    icon: <User className="w-5 h-5" />,
    title: 'Hồ sơ cá nhân',
    desc: 'Cập nhật thông tin',
    color: '#f59e0b',
  },
  {
    id: 'qlink-support',
    icon: <Bell className="w-5 h-5" />,
    title: 'Thông báo',
    desc: 'Xem thông báo mới nhất',
    color: '#3b82f6',
  },
];
