import { UserRole } from '@shared/models/user.model';
import { useAuthStore } from '@shared/store/auth.store';
import { AdminDashboard } from './admin/AdminDashboard';
import { GuardDashboard } from './guard/GuardDashboard';
import { MemberOverview } from './MemberOverview';

export function DashboardPage() {
  const role = useAuthStore((s) => s.user?.role);

  if (role === UserRole.ADMIN) return <AdminDashboard />;
  if (role === UserRole.SECURITY) return <GuardDashboard />;
  return <MemberOverview />;
}
