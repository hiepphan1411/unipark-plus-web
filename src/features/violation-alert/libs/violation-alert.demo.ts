// ============================================================
// Demo data cho Violation Alert
// TODO: GET /violation/alerts
// TODO: PATCH /violation/alerts/:id/confirm
// TODO: PATCH /violation/alerts/:id/false-alarm
// ============================================================

export type ViolationLevel = 'light' | 'medium' | 'severe';
export type ViolationStatus = 'pending' | 'confirmed' | 'false';

export interface ViolationAlert {
  id: number;
  slot: string;
  level: ViolationLevel;
  status: ViolationStatus;
  time: string;
  plate: string;
  ownerName: string;
  ownerEmail: string;
  ownerReputation: number;
  imageUrl: string;
}

export const DEMO_VIOLATIONS: ViolationAlert[] = [
  { id: 1, slot: 'A-12', level: 'severe', status: 'pending', time: '2026-09-14 14:20', plate: '59F1-99999', ownerName: 'Nguyễn Văn A', ownerEmail: 'nguyenvana@iuh.edu.vn', ownerReputation: 45, imageUrl: '' },
  { id: 2, slot: 'B-05', level: 'medium', status: 'pending', time: '2026-09-14 13:45', plate: '51H-11111', ownerName: 'Trần Thị B', ownerEmail: 'tranthib@iuh.edu.vn', ownerReputation: 78, imageUrl: '' },
  { id: 3, slot: 'C-18', level: 'light', status: 'pending', time: '2026-09-14 12:30', plate: '59C1-22222', ownerName: 'Lê Văn C', ownerEmail: 'levanc@iuh.edu.vn', ownerReputation: 92, imageUrl: '' },
  { id: 4, slot: 'A-03', level: 'medium', status: 'confirmed', time: '2026-09-14 11:15', plate: '59F1-33333', ownerName: 'Phạm Thị D', ownerEmail: 'phamthid@iuh.edu.vn', ownerReputation: 60, imageUrl: '' },
  { id: 5, slot: 'D-09', level: 'severe', status: 'false', time: '2026-09-14 10:00', plate: '51H-44444', ownerName: 'Hoàng Văn E', ownerEmail: 'hoangvane@iuh.edu.vn', ownerReputation: 88, imageUrl: '' },
  { id: 6, slot: 'B-14', level: 'light', status: 'confirmed', time: '2026-09-14 09:20', plate: '59C1-55555', ownerName: 'Vũ Thị F', ownerEmail: 'vuthif@iuh.edu.vn', ownerReputation: 72, imageUrl: '' },
];
