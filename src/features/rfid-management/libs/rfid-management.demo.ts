// ============================================================
// Demo data cho RFID Management
// TODO: GET /admin/rfid/requests
// TODO: POST /admin/rfid/assign
// ============================================================

export interface RfidRequest {
  id: number;
  requesterName: string;
  requesterEmail: string;
  requestTime: string;
  status: 'waiting' | 'assigned' | 'cancelled';
  assignedCardId?: string;
}

export const DEMO_RFID_REQUESTS: RfidRequest[] = [
  { id: 1, requesterName: 'Nguyễn Văn A', requesterEmail: 'nguyenvana@iuh.edu.vn', requestTime: '2026-09-14 08:30', status: 'waiting' },
  { id: 2, requesterName: 'Trần Thị B', requesterEmail: 'tranthib@iuh.edu.vn', requestTime: '2026-09-13 15:45', status: 'assigned', assignedCardId: '04:12:3A:4B:5C:6D' },
  { id: 3, requesterName: 'Lê Văn C', requesterEmail: 'levanc@iuh.edu.vn', requestTime: '2026-09-12 10:20', status: 'cancelled' },
  { id: 4, requesterName: 'Phạm Thị D', requesterEmail: 'phamthid@iuh.edu.vn', requestTime: '2026-09-14 14:15', status: 'waiting' },
];
