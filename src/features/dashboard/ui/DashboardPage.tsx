import { UserRole } from '@shared/models/user.model';
import { useAuthStore } from '@shared/store/auth.store';
import { AdminDashboard } from './admin/AdminDashboard';
import { GuardDashboard } from './guard/GuardDashboard';
import { MemberOverview } from './MemberOverview';

// ============================================================
// DashboardPage - màn Tổng quan, mỗi vai trò một dashboard.
// Tiêu đề trang do AppShell dựng từ SCREENS, màn hình chỉ trả về phần thân.
// ============================================================
export function DashboardPage() {
  const role = useAuthStore((s) => s.user?.role);

  if (role === UserRole.ADMIN) return <AdminDashboard />;
  if (role === UserRole.SECURITY) return <GuardDashboard />;
  return <MemberOverview />;
}
