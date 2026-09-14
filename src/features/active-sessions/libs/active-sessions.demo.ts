// ============================================================
// Demo data cho Active Sessions
// TODO: GET /admin/active-sessions
// ============================================================

export interface ActiveSession {
  id: string;
  plate: string;
  ownerName: string;
  userType: 'student' | 'lecturer' | 'guest';
  paymentType: 'monthlyPass' | 'perSession' | 'guestPass';
  slot: string;
  entryTime: string;
  reputationScore: number;
}

export const DEMO_ACTIVE_SESSIONS: ActiveSession[] = [
  { id: '1', plate: '59F1-11111', ownerName: 'Nguyễn Văn A', userType: 'student', paymentType: 'monthlyPass', slot: 'A-12', entryTime: '2026-09-14 07:30', reputationScore: 85 },
  { id: '2', plate: '51H-22222', ownerName: 'Trần Thị B', userType: 'lecturer', paymentType: 'perSession', slot: 'B-05', entryTime: '2026-09-14 08:15', reputationScore: 95 },
  { id: '3', plate: '59C1-33333', ownerName: 'Khách', userType: 'guest', paymentType: 'guestPass', slot: 'C-10', entryTime: '2026-09-14 09:00', reputationScore: 100 },
  { id: '4', plate: '60B1-44444', ownerName: 'Lê Văn C', userType: 'student', paymentType: 'perSession', slot: 'A-01', entryTime: '2026-09-14 10:20', reputationScore: 45 },
];

export const SESSION_STATS = {
  currentlyParked: 342,
  totalCapacity: 500,
};
