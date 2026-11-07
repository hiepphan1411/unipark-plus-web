import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  AdminDashboardDto,
  AdminDashboardParams,
  GuardDashboardDto,
} from '../models/dashboard.model';

interface LegacyAdminDashboardDto {
  revenueToday?: number;
  revenueMonth?: number;
  totalEntriesExits?: number;
  violationRate?: number;
  aiAccuracy?: number;
  revenueChart?: { day: string; value: number }[];
  lowReputationUsers?: {
    id: number;
    name?: string;
    type?: string;
    score?: number;
  }[];
}

function normalizeAdminDashboard(
  raw: AdminDashboardDto | LegacyAdminDashboardDto,
  params: AdminDashboardParams,
): AdminDashboardDto {
  if ('kpis' in raw && raw.kpis?.revenue) {
    return raw;
  }

  const legacy = raw as LegacyAdminDashboardDto;
  const revenueByDay = (legacy.revenueChart ?? []).map((item) => ({
    date: item.day,
    parkingFee: item.value,
    packagePurchase: 0,
    refund: 0,
    netRevenue: item.value,
  }));
  const lowReputationUsers = (legacy.lowReputationUsers ?? []).map((user) => ({
    id: user.id,
    fullName: user.name ?? null,
    email: '',
    role: user.type ?? 'student',
    reputationPoint: user.score ?? 0,
  }));
  const usersByRole = Array.from(
    lowReputationUsers.reduce((roles, user) => {
      roles.set(user.role, (roles.get(user.role) ?? 0) + 1);
      return roles;
    }, new Map<string, number>()),
    ([role, count]) => ({ role, count }),
  );
  const periodRevenue = revenueByDay.reduce(
    (sum, day) => sum + day.parkingFee + day.packagePurchase,
    0,
  );
  const avgReputation =
    lowReputationUsers.length > 0
      ? Math.round(
          lowReputationUsers.reduce((sum, user) => sum + user.reputationPoint, 0) /
            lowReputationUsers.length,
        )
      : 0;
  const days = 'days' in params ? params.days : 7;

  return {
    days,
    from: 'from' in params ? params.from : '',
    to: 'to' in params ? params.to : '',
    kpis: {
      revenue: { value: periodRevenue, previous: 0 },
      refund: { value: 0, previous: 0 },
      netRevenue: { value: periodRevenue, previous: 0 },
      revenueToday: legacy.revenueToday ?? 0,
      revenueMonth: legacy.revenueMonth ?? 0,
      // Dạng cũ không có sức chứa bãi - để 0, thẻ "Chỗ trống" hiện 0 / 0 thay vì vỡ trang
      totalSlots: 0,
      slotsAvailable: 0,
      entries: { value: legacy.totalEntriesExits ?? 0, previous: 0 },
      vehiclesParked: 0,
      violations: { value: Math.round(legacy.violationRate ?? 0), previous: 0 },
      openComplaints: 0,
      members: usersByRole.reduce((sum, role) => sum + role.count, 0),
      avgReputation,
    },
    revenueByDay,
    trafficByDay: revenueByDay.map((day) => ({
      date: day.date,
      entries: 0,
      exits: 0,
    })),
    violationsByDay: revenueByDay.map((day) => ({
      date: day.date,
      minor: 0,
      moderate: 0,
      severe: 0,
    })),
    reputationDistribution: [
      { label: '< 50', min: 0, count: lowReputationUsers.filter((user) => user.reputationPoint < 50).length },
      {
        label: '50-79',
        min: 50,
        count: lowReputationUsers.filter(
          (user) => user.reputationPoint >= 50 && user.reputationPoint < 80,
        ).length,
      },
      { label: '>= 80', min: 80, count: lowReputationUsers.filter((user) => user.reputationPoint >= 80).length },
    ],
    usersByRole,
    lowReputationUsers,
  };
}

// ============================================================
// Dashboard API Service
// ============================================================
export const dashboardService = {
  /** GET /dashboard/admin?days= hoặc ?from=&to= - Admin */
  getAdmin: (params: AdminDashboardParams) =>
    http
      .get<AdminDashboardDto | LegacyAdminDashboardDto>(
        API_ENDPOINTS.dashboard.admin,
        { params },
      )
      .then((data) => normalizeAdminDashboard(data, params)),

  /** GET /dashboard/guard - Bảo vệ/Admin */
  getGuard: () => http.get<GuardDashboardDto>(API_ENDPOINTS.dashboard.guard),
};
