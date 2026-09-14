// ============================================================
// Demo data cho Reputation Log & Escalations
// TODO: GET /admin/reputation/logs
// TODO: GET /admin/reputation/escalations
// ============================================================

export interface ReputationLog {
  id: number;
  time: string;
  userName: string;
  eventType: 'violation' | 'appeal_won' | 'good_behavior';
  pointChange: number;
  totalAfter: number;
  handler: string;
}

export const DEMO_REPUTATION_LOGS: ReputationLog[] = [
  { id: 1, time: '2026-09-14 10:15', userName: 'Phạm Thị D', eventType: 'violation', pointChange: -15, totalAfter: 35, handler: 'System (AI)' },
  { id: 2, time: '2026-09-13 14:20', userName: 'Nguyễn Văn A', eventType: 'appeal_won', pointChange: +10, totalAfter: 45, handler: 'Admin' },
  { id: 3, time: '2026-09-12 09:00', userName: 'Lê Văn C', eventType: 'good_behavior', pointChange: +2, totalAfter: 100, handler: 'System' },
];
