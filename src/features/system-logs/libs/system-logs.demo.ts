// ============================================================
// Demo data cho System Logs
// TODO: GET /admin/logs
// ============================================================

export interface SystemLog {
  id: number;
  time: string;
  actor: string;
  action: 'login' | 'gate_override' | 'config_change' | 'lock_account' | 'system_error';
  ipAddress: string;
  details: string;
}

export const DEMO_LOGS: SystemLog[] = [
  { id: 1, time: '2026-09-14 15:30', actor: 'Bảo vệ 1', action: 'gate_override', ipAddress: '192.168.1.50', details: 'Mở barrier thủ công cổng vào cho xe 59F1-11111' },
  { id: 2, time: '2026-09-14 14:20', actor: 'Admin', action: 'lock_account', ipAddress: '10.0.0.15', details: 'Khóa tài khoản phamthid@iuh.edu.vn do vi phạm 3 lần liên tiếp' },
  { id: 3, time: '2026-09-14 12:00', actor: 'System', action: 'system_error', ipAddress: 'localhost', details: 'Lỗi kết nối camera CAM-SRV-02 timeout 5000ms' },
  { id: 4, time: '2026-09-14 10:15', actor: 'Admin', action: 'config_change', ipAddress: '10.0.0.15', details: 'Thay đổi angleThreshold của CAM-SRV-01 từ 10 sang 15' },
  { id: 5, time: '2026-09-14 07:00', actor: 'Bảo vệ 1', action: 'login', ipAddress: '192.168.1.50', details: 'Đăng nhập thành công' },
];
