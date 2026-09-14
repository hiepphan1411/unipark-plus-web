// ============================================================
// Demo data cho Guest Parking
// TODO: GET /guest/sessions
// TODO: PATCH /guest/sessions/:id/checkout
// ============================================================

export interface GuestSession {
  id: string;
  plate: string;
  phone: string;
  entryTime: string;
  durationHours: number;
  tempFee: number;
  status: 'parked' | 'completed';
}

export const DEMO_GUESTS: GuestSession[] = [
  { id: 'GS-1001', plate: '59F1-11111', phone: '0901234567', entryTime: '2026-09-14 08:30', durationHours: 7, tempFee: 15000, status: 'parked' },
  { id: 'GS-1002', plate: '51H-22222', phone: '0912345678', entryTime: '2026-09-14 10:15', durationHours: 5.25, tempFee: 30000, status: 'parked' },
  { id: 'GS-1003', plate: '59C1-33333', phone: '0923456789', entryTime: '2026-09-14 13:00', durationHours: 2.5, tempFee: 5000, status: 'parked' },
  { id: 'GS-1004', plate: '60B1-44444', phone: '0934567890', entryTime: '2026-09-14 14:10', durationHours: 1.3, tempFee: 5000, status: 'parked' },
];

export const GUEST_STATS = {
  currentGuests: 12,
  quota: 50,
};
