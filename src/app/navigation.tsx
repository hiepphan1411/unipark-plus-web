import type { ReactNode } from 'react';
import { ShellButton } from '@shared/ui/layout';
import type { ShellScreen } from '@shared/ui/layout';
import { ROUTES } from '@shared/constants/api.constants';
import { ComingSoonPage } from '@features/shell/ui/ComingSoonPage';

// User (Student/Lecturer)
import { DashboardPage } from '@features/dashboard/ui/DashboardPage';
import { AccountPage } from '@features/account/ui/AccountPage';

// Guard
import { GuardDashboardPage } from '@features/guard-dashboard/ui/GuardDashboardPage';
import { ParkingMonitorPage } from '@features/parking-monitor/ui/ParkingMonitorPage';
import { ManualGatePage } from '@features/manual-gate/ui/ManualGatePage';
import { ViolationAlertPage } from '@features/violation-alert/ui/ViolationAlertPage';
import { ComplaintPage } from '@features/complaint/ui/ComplaintPage';
import { GuestParkingPage } from '@features/guest-parking/ui/GuestParkingPage';

// Admin
import { AdminDashboardPage } from '@features/admin-dashboard/ui/AdminDashboardPage';
import { PricingPage } from '@features/pricing/ui/PricingPage';
import { CameraConfigPage } from '@features/camera-config/ui/CameraConfigPage';
import { ActiveSessionsPage } from '@features/active-sessions/ui/ActiveSessionsPage';
import { UserManagementPage } from '@features/user-management/ui/UserManagementPage';
import { RfidManagementPage } from '@features/rfid-management/ui/RfidManagementPage';
import { ReputationPage } from '@features/reputation/ui/ReputationPage';
import { TransactionsPage } from '@features/transactions/ui/TransactionsPage';
import { SystemLogsPage } from '@features/system-logs/ui/SystemLogsPage';
import { ReportsPage } from '@features/reports/ui/ReportsPage';

// ============================================================
// NGUỒN DUY NHẤT khai báo màn hình chạy trong AppShell.
// ============================================================
export interface ScreenConfig extends ShellScreen {
  element: ReactNode;
}

export const SCREENS: ScreenConfig[] = [
  // ============================================================
  // SV & GV
  // ============================================================
  {
    id: 'dashboard',
    path: ROUTES.DASHBOARD,
    label: 'Tổng quan',
    title: 'Tổng quan',
    subtitle: 'Tình trạng toàn hệ thống bãi đỗ trong 24 giờ gần nhất.',
    icon: 'home',
    dockIcon: 'chart',
    inPill: true,
    inDock: true,
    roles: ['student', 'lecturer'],
    element: <DashboardPage />,
    actions: (
      <>
        <ShellButton icon="clock">Hôm nay</ShellButton>
        <ShellButton icon="plus" variant="ink">
          Thêm bãi xe
        </ShellButton>
      </>
    ),
  },
  {
    id: 'account',
    path: ROUTES.ACCOUNT,
    label: 'Tài khoản',
    title: 'Tài khoản',
    subtitle: 'Hồ sơ, giao diện và phiên đăng nhập.',
    icon: 'user',
    dockIcon: 'wallet',
    inPill: true,
    inDock: true,
    roles: ['student', 'lecturer', 'security', 'admin'],
    element: <AccountPage />,
  },
  {
    id: 'explore',
    path: ROUTES.EXPLORE,
    label: 'Tìm bãi',
    title: 'Tìm bãi đỗ',
    subtitle: 'Lọc theo khoảng cách, giá và số chỗ còn trống theo thời gian thực.',
    icon: 'search',
    dockIcon: 'pin',
    inPill: true,
    inDock: true,
    roles: ['student', 'lecturer'],
    element: (
      <ComingSoonPage
        icon="pin"
        summary="Bản đồ bãi đỗ trong khuôn viên, lọc theo khoảng cách và số chỗ trống cập nhật realtime qua MQTT."
        pendingApis={['GET /parking-lot', 'GET /parking-lot/:id/availability', 'WS /realtime/slots']}
      />
    ),
  },

  // ============================================================
  // Bảo vệ (Security)
  // ============================================================
  {
    id: 'guard-dashboard',
    path: ROUTES.GUARD_DASHBOARD,
    label: 'Bảng điều khiển',
    title: 'Bảng điều khiển (Bảo vệ)',
    subtitle: 'Tổng quan tình trạng bãi xe và cảnh báo nhanh.',
    icon: 'home',
    inPill: true,
    inDock: true,
    roles: ['security'],
    element: <GuardDashboardPage />,
  },
  {
    id: 'parking-monitor',
    path: ROUTES.PARKING_MONITOR,
    label: 'Giám sát live',
    title: 'Giám sát live',
    subtitle: 'Theo dõi sơ đồ bãi xe và luồng camera thời gian thực.',
    icon: 'camera',
    inPill: true,
    inDock: true,
    roles: ['security'],
    element: <ParkingMonitorPage />,
  },
  {
    id: 'manual-gate',
    path: ROUTES.MANUAL_GATE,
    label: 'Mở rào',
    title: 'Xử lý thủ công',
    subtitle: 'Mở barrier thủ công hoặc in vé cho khách.',
    icon: 'scan',
    inPill: true,
    inDock: true,
    roles: ['security'],
    element: <ManualGatePage />,
  },
  {
    id: 'violation-alerts',
    path: ROUTES.VIOLATION_ALERTS,
    label: 'Cảnh báo',
    title: 'Cảnh báo vi phạm',
    subtitle: 'Xử lý cảnh báo từ hệ thống AI Vision.',
    icon: 'alert',
    badge: true,
    inPill: true,
    inDock: true,
    roles: ['security'],
    element: <ViolationAlertPage />,
  },
  {
    id: 'complaints',
    path: ROUTES.COMPLAINTS,
    label: 'Khiếu nại',
    title: 'Xử lý khiếu nại',
    subtitle: 'Tiếp nhận và xử lý khiếu nại từ sinh viên, giảng viên.',
    icon: 'fileText',
    inPill: true,
    inDock: true,
    roles: ['security'],
    element: <ComplaintPage />,
  },
  {
    id: 'guest-parking',
    path: ROUTES.GUEST_PARKING,
    label: 'Khách',
    title: 'Khách vãng lai',
    subtitle: 'Quản lý phiên đỗ xe và thanh toán của khách.',
    icon: 'users',
    inPill: true,
    inDock: true,
    roles: ['security'],
    element: <GuestParkingPage />,
  },

  // ============================================================
  // Quản trị viên (Admin)
  // ============================================================
  {
    id: 'admin-dashboard',
    path: ROUTES.ADMIN_DASHBOARD,
    label: 'Tổng quan',
    title: 'Tổng quan (Admin)',
    subtitle: 'Thống kê toàn cảnh hệ thống.',
    icon: 'home',
    inPill: true,
    inDock: true,
    roles: ['admin'],
    element: <AdminDashboardPage />,
  },
  {
    id: 'pricing',
    path: ROUTES.PRICING,
    label: 'Bảng giá',
    title: 'Cấu hình bảng giá',
    subtitle: 'Quản lý giá vé lượt và gói cước tháng.',
    icon: 'tag',
    inPill: true,
    inDock: true,
    roles: ['admin'],
    element: <PricingPage />,
  },
  {
    id: 'camera-config',
    path: ROUTES.CAMERA_CONFIG,
    label: 'Camera AI',
    title: 'Cấu hình Camera',
    subtitle: 'Quản lý camera và cấu hình AI Vision (ROI, góc chụp).',
    icon: 'camera',
    inPill: true,
    inDock: true,
    roles: ['admin'],
    element: <CameraConfigPage />,
  },
  {
    id: 'active-sessions',
    path: ROUTES.ACTIVE_SESSIONS,
    label: 'Phiên giữ xe',
    title: 'Phiên giữ xe',
    subtitle: 'Quản lý các lượt xe đang đỗ tại bãi.',
    icon: 'car',
    inPill: true,
    inDock: true,
    roles: ['admin'],
    element: <ActiveSessionsPage />,
  },
  {
    id: 'user-management',
    path: ROUTES.USER_MANAGEMENT,
    label: 'Người dùng',
    title: 'Quản lý người dùng',
    subtitle: 'Tài khoản sinh viên, giảng viên, nhân viên.',
    icon: 'users',
    inPill: true,
    inDock: true,
    roles: ['admin'],
    element: <UserManagementPage />,
  },
  {
    id: 'rfid-management',
    path: ROUTES.RFID_MANAGEMENT,
    label: 'Thẻ RFID',
    title: 'Quản lý thẻ RFID',
    subtitle: 'Gán thẻ và xử lý yêu cầu phát hành thẻ.',
    icon: 'scan',
    inPill: true,
    inDock: true,
    roles: ['admin'],
    element: <RfidManagementPage />,
  },
  {
    id: 'reputation',
    path: ROUTES.REPUTATION,
    label: 'Uy tín',
    title: 'Điểm uy tín',
    subtitle: 'Lịch sử trừ điểm và khiếu nại leo thang.',
    icon: 'star',
    inPill: false,
    inDock: true,
    roles: ['admin'],
    element: <ReputationPage />,
  },
  {
    id: 'transactions',
    path: ROUTES.TRANSACTIONS,
    label: 'Giao dịch',
    title: 'Giao dịch tài chính',
    subtitle: 'Nạp tiền, trừ tiền vé và mua gói cước.',
    icon: 'creditCard',
    inPill: false,
    inDock: true,
    roles: ['admin'],
    element: <TransactionsPage />,
  },
  {
    id: 'system-logs',
    path: ROUTES.SYSTEM_LOGS,
    label: 'Nhật ký',
    title: 'Nhật ký hệ thống',
    subtitle: 'Theo dõi hoạt động hệ thống và lỗi.',
    icon: 'fileText',
    inPill: false,
    inDock: true,
    roles: ['admin'],
    element: <SystemLogsPage />,
  },
  {
    id: 'reports',
    path: ROUTES.REPORTS,
    label: 'Báo cáo',
    title: 'Báo cáo thống kê',
    subtitle: 'Xuất dữ liệu theo kỳ báo cáo.',
    icon: 'pieChart',
    inPill: false,
    inDock: true,
    roles: ['admin'],
    element: <ReportsPage />,
  },
  
  // ============================================================
  // Các màn hình chưa phân loại
  // ============================================================
  {
    id: 'settings',
    path: ROUTES.SETTINGS,
    label: 'Cài đặt',
    title: 'Cài đặt hệ thống',
    subtitle: 'Cấu hình bãi, giá vé và ngưỡng nhận diện biển số.',
    icon: 'gear',
    inDock: true,
    element: (
      <ComingSoonPage
        icon="gear"
        summary="Giá vé theo loại xe, khung giờ, ngưỡng tin cậy tối thiểu của AI service."
        pendingApis={['GET /config/pricing', 'PATCH /config/pricing', 'PATCH /config/alpr']}
      />
    ),
  },
];
