// ============================================================
// Demo data cho User Management
// TODO: GET /admin/users
// TODO: PATCH /admin/users/:id/lock
// ============================================================

export interface UserDetail {
  id: number;
  fullName: string;
  email: string;
  role: 'student' | 'lecturer' | 'security' | 'admin';
  status: 'active' | 'locked';
  reputationPoint: number;
  registeredAt: string;
}

export const DEMO_USERS: UserDetail[] = [
  { id: 1, fullName: 'Nguyễn Văn A', email: 'nguyenvana@iuh.edu.vn', role: 'student', status: 'active', reputationPoint: 45, registeredAt: '2023-09-01' },
  { id: 2, fullName: 'Trần Thị B', email: 'tranthib@iuh.edu.vn', role: 'student', status: 'active', reputationPoint: 90, registeredAt: '2023-09-05' },
  { id: 3, fullName: 'Lê Văn C', email: 'levanc@iuh.edu.vn', role: 'lecturer', status: 'active', reputationPoint: 100, registeredAt: '2021-08-15' },
  { id: 4, fullName: 'Bảo vệ 1', email: 'security1@unipark.vn', role: 'security', status: 'active', reputationPoint: 100, registeredAt: '2023-10-10' },
  { id: 5, fullName: 'Phạm Thị D', email: 'phamthid@iuh.edu.vn', role: 'student', status: 'locked', reputationPoint: 30, registeredAt: '2024-01-20' },
];
