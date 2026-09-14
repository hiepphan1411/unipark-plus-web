// ============================================================
// Demo data cho Parking Monitor
// TODO: Thay bằng API khi Backend có endpoint:
//   WS /realtime/slots
//   GET /parking-lot/:id/map
//   GET /vehicle-checkin/sessions/:slotId
// ============================================================

export type SlotStatus = 'empty' | 'occupied' | 'violation';

export interface ParkingSlot {
  id: string;
  row: string;
  col: number;
  status: SlotStatus;
  plate?: string;
  entryTime?: string;
}

// 6 hàng × 8 cột = 48 ô
export const DEMO_SLOTS: ParkingSlot[] = Array.from({ length: 48 }, (_, i) => {
  const row = String.fromCharCode(65 + Math.floor(i / 8)); // A-F
  const col = (i % 8) + 1;
  const rand = Math.random();
  const status: SlotStatus = rand < 0.55 ? 'occupied' : rand < 0.92 ? 'empty' : 'violation';
  return {
    id: `${row}-${col.toString().padStart(2, '0')}`,
    row,
    col,
    status,
    plate: status !== 'empty' ? `59F1-${(10000 + i * 137).toString().slice(-5)}` : undefined,
    entryTime: status !== 'empty' ? `${7 + Math.floor(Math.random() * 7)}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}` : undefined,
  };
});

export interface CameraFeed {
  id: string;
  label: string;
  role: 'entry' | 'exit' | 'surveillance' | 'alpr';
}

export const DEMO_CAMERAS: CameraFeed[] = [
  { id: 'cam-01', label: 'Cổng vào', role: 'entry' },
  { id: 'cam-02', label: 'Cổng ra', role: 'exit' },
  { id: 'cam-03', label: 'Giám sát khu A-C', role: 'surveillance' },
  { id: 'cam-04', label: 'ALPR gần nhất', role: 'alpr' },
];
