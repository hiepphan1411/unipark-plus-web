// ============================================================
// Dashboard - khớp với BE modules/dashboard/dto
// ============================================================
export type DashboardRangeDays = 7 | 30 | 90;

export interface PeriodMetric {
  value: number;
  previous: number;
}

/** days = N ngày gần nhất; from/to = khoảng tùy chỉnh (ưu tiên hơn days) */
export type AdminDashboardParams = { days: DashboardRangeDays } | { from: string; to: string };

export interface AdminDashboardDto {
  days: number;
  from: string;
  to: string;
  kpis: {
    revenue: PeriodMetric;
    refund: PeriodMetric;
    netRevenue: PeriodMetric;
    revenueToday: number;
    revenueMonth: number;
    totalSlots: number;
    slotsAvailable: number;
    entries: PeriodMetric;
    vehiclesParked: number;
    violations: PeriodMetric;
    openComplaints: number;
    members: number;
    avgReputation: number;
  };
  revenueByDay: { date: string; parkingFee: number; packagePurchase: number; refund: number; netRevenue: number }[];
  trafficByDay: { date: string; entries: number; exits: number }[];
  violationsByDay: { date: string; minor: number; moderate: number; severe: number }[];
  reputationDistribution: { label: string; min: number; count: number }[];
  usersByRole: { role: string; count: number }[];
  lowReputationUsers: {
    id: number;
    fullName: string | null;
    email: string;
    role: string;
    reputationPoint: number;
  }[];
}

export interface GuardDashboardDto {
  kpis: {
    vehiclesParked: number;
    totalSlots: number;
    slotsAvailable: number;
    entriesToday: number;
    exitsToday: number;
    pendingReviews: number;
    guestsWaiting: number;
  };
  hourlyTraffic: { hour: number; entries: number; exits: number }[];
  recentSessions: {
    id: string;
    plate: string;
    entryTime: string;
    exitTime: string | null;
    status: string;
  }[];
  pendingReviews: {
    id: string;
    source: string;
    userName: string | null;
    eventType: string;
    impactPoints: number;
    evidenceUrl: string | null;
    submittedAt: string;
  }[];
}
