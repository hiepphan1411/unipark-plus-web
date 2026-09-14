// ============================================================
// Demo data cho Admin Dashboard
// TODO: GET /admin/dashboard/stats
// TODO: GET /admin/dashboard/revenue-chart
// ============================================================

export const ADMIN_STATS = {
  revenueToday: 1250000,
  revenueMonth: 35000000,
  totalEntriesExits: 1450,
  violationRate: 2.4, // %
  aiAccuracy: 98.5, // %
};

export const REVENUE_CHART = [
  { day: 'T2', value: 1100000 },
  { day: 'T3', value: 1050000 },
  { day: 'T4', value: 1200000 },
  { day: 'T5', value: 1350000 },
  { day: 'T6', value: 1150000 },
  { day: 'T7', value: 950000 },
  { day: 'CN', value: 850000 },
];

export const REVENUE_SOURCES = [
  { label: 'Gói tháng', value: 25000000, color: 'bg-brand' },
  { label: 'Lượt SV/GV', value: 7500000, color: 'bg-info' },
  { label: 'Khách vãng lai', value: 2500000, color: 'bg-warning' },
];

export const LOW_REPUTATION_USERS = [
  { id: 1, name: 'Phạm Thị D', type: 'student', score: 35 },
  { id: 2, name: 'Nguyễn Văn A', type: 'student', score: 45 },
  { id: 3, name: 'Lê Văn C', type: 'lecturer', score: 50 },
  { id: 4, name: 'Trần Thị B', type: 'student', score: 60 },
  { id: 5, name: 'Hoàng Văn E', type: 'student', score: 65 },
];
