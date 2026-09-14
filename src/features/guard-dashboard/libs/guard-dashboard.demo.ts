// ============================================================
// Demo data cho Guard Dashboard
// TODO: Thay bằng API khi Backend có endpoint:
//   GET /parking-lot/stats
//   GET /vehicle-checkin/sessions/recent
//   GET /violation/alerts/recent
// ============================================================

export interface QuickStat {
  vehiclesParked: number;
  totalSlots: number;
  slotsAvailable: number;
  guestInLot: number;
  pendingAlerts: number;
}

export const DEMO_STATS: QuickStat = {
  vehiclesParked: 342,
  totalSlots: 500,
  slotsAvailable: 158,
  guestInLot: 12,
  pendingAlerts: 3,
};

export interface HourlyEntry {
  hour: string;
  entry: number;
  exit: number;
}

export const DEMO_HOURLY: HourlyEntry[] = [
  { hour: '06:00', entry: 12, exit: 2 },
  { hour: '07:00', entry: 85, exit: 8 },
  { hour: '08:00', entry: 64, exit: 5 },
  { hour: '09:00', entry: 38, exit: 12 },
  { hour: '10:00', entry: 22, exit: 18 },
  { hour: '11:00', entry: 15, exit: 45 },
  { hour: '12:00', entry: 8, exit: 62 },
  { hour: '13:00', entry: 42, exit: 10 },
  { hour: '14:00', entry: 28, exit: 15 },
];

export interface RecentCheckin {
  id: number;
  plate: string;
  time: string;
  type: 'student' | 'lecturer' | 'guest';
  status: 'success' | 'manual';
}

export const DEMO_CHECKINS: RecentCheckin[] = [
  { id: 1, plate: '59F1-12345', time: '14:32', type: 'student', status: 'success' },
  { id: 2, plate: '51H-98765', time: '14:28', type: 'lecturer', status: 'success' },
  { id: 3, plate: '59C1-55555', time: '14:15', type: 'guest', status: 'manual' },
  { id: 4, plate: '59F1-88888', time: '14:02', type: 'student', status: 'success' },
  { id: 5, plate: '51F-77777', time: '13:55', type: 'student', status: 'success' },
];

export interface RecentAlert {
  id: number;
  slot: string;
  level: 'light' | 'medium' | 'severe';
  time: string;
  plate: string;
}

export const DEMO_ALERTS: RecentAlert[] = [
  { id: 1, slot: 'A-12', level: 'severe', time: '14:20', plate: '59F1-99999' },
  { id: 2, slot: 'B-05', level: 'medium', time: '13:45', plate: '51H-11111' },
  { id: 3, slot: 'C-18', level: 'light', time: '12:30', plate: '59C1-22222' },
];
