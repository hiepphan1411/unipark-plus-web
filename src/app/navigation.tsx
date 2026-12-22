import type { ReactNode } from "react";
import { useMemo } from "react";
import type { NavGroup, ShellScreen } from "@shared/ui/layout";
import { ROUTES } from "@shared/constants/api.constants";
import { UserRole } from "@shared/models/user.model";
import { useAuthStore } from "@shared/store/auth.store";
import { DashboardPage } from "@features/dashboard/ui/DashboardPage";
import { AccountPage } from "@features/account/ui/AccountPage";
import { RfidCardManagePage } from "@features/rfid-card-manage/ui/RfidCardManagePage";
import { RfidCardIssuancePage } from "@features/rfid-card-issuance/ui/RfidCardIssuancePage";
import { GateConsolePage } from "@features/gate-monitor/ui/GateConsolePage";
import { NotificationTestPage } from "@features/notification-test/ui/NotificationTestPage";
import { DevParkingFlowPage } from "@features/dev-parking-flow/ui/DevParkingFlowPage";
import { ComplaintsPage } from "@features/reputation/ui/ComplaintsPage";
import { ReputationLedgerPage } from "@features/reputation/ui/ReputationLedgerPage";
import { SettingsPage } from "@features/settings/ui/SettingsPage";
import { SystemParametersPage } from "@features/system-parameters/ui/SystemParametersPage";
import { SystemConfigPage } from "@features/system-config/ui/SystemConfigPage";
import { PricingRulesPage } from "@features/pricing-rules/ui/PricingRulesPage";
import { UsersPage } from "@features/users/ui/UsersPage";
import { VehiclesPage } from "@features/vehicles/ui/VehiclesPage";
import { PackagesPage } from "@features/packages/ui/PackagesPage";
import { TransactionsPage } from "@features/transactions/ui/TransactionsPage";
import { ParkingSessionsPage } from "@features/parking-sessions/ui/ParkingSessionsPage";
import { CamerasPage } from "@features/cameras/ui/CamerasPage";
import { ParkingMonitorPage } from "@features/parking-monitor/ui/ParkingMonitorPage";
import { ParkingViolationsPage } from "@features/parking-monitor/ui/ParkingViolationsPage";
import { ParkingZonesPage } from "@features/parking-monitor/ui/ParkingZonesPage";
import { ShiftsPage } from "@features/shifts/ui/ShiftsPage";
import { MyShiftsPage } from "@features/shifts/ui/MyShiftsPage";
import { usePendingLeaveCount, useShiftNotifications } from "@features/shifts/libs/use-guard-leaves";
import { ReportsPage } from "@features/reports/ui/ReportsPage";
import { FaceAccessLogPage } from "@features/face-access-log/ui/FaceAccessLogPage";
import { GateAuditLogPage } from "@features/gate-audit/ui/GateAuditLogPage";
import { LostVehiclesPage } from "@features/lost-vehicles/ui/LostVehiclesPage";
import { SystemHealthPage } from "@features/system-health/ui/SystemHealthPage";
import { useLostVehicleOpenCount } from "@features/lost-vehicles/libs/use-lost-vehicles";

export interface ScreenConfig extends ShellScreen {
  /** Nội dung render trong <Outlet /> của AppShell */
  element: ReactNode;
  /** Chỉ hiện trên nav/dock và cho phép truy cập route nếu role hiện tại nằm trong danh sách này (bỏ trống = mọi role đã đăng nhập đều thấy) */
  roles?: UserRole[];
}

const ADMIN = [UserRole.ADMIN];
const STAFF = [UserRole.SECURITY, UserRole.ADMIN];

export const NAV_GROUPS: NavGroup[] = [
  { id: "overview", label: "Tổng quan", icon: "chart" },
  { id: "parking", label: "Vận hành bãi xe", icon: "pin" },
  { id: "vehicles", label: "Phương tiện & thẻ", icon: "car" },
  { id: "people", label: "Người dùng & nhân sự", icon: "users" },
  { id: "reputation", label: "Uy tín & khiếu nại", icon: "shield" },
  { id: "finance", label: "Tài chính", icon: "wallet" },
  { id: "personal", label: "Cá nhân", icon: "user" },
  { id: "system", label: "Hệ thống", icon: "gear" },
];

export const SCREENS: ScreenConfig[] = [
  {
    id: "dashboard",
    group: "overview",
    path: ROUTES.DASHBOARD,
    label: "Dashboard",
    title: "Tổng quan",
    icon: "home",
    dockIcon: "chart",
    inPill: true,
    inDock: true,
    element: <DashboardPage />,
  },
  {
    id: "reports",
    group: "overview",
    path: ROUTES.REPORTS,
    label: "Báo cáo thống kê",
    title: "Báo cáo thống kê",
    icon: "book",
    inDock: true,
    roles: ADMIN,
    element: <ReportsPage />,
  },

  {
    id: "gate-monitor",
    group: "parking",
    path: ROUTES.GATE_MONITOR,
    label: "Vào/Ra bãi",
    title: "Vào/Ra bãi",
    icon: "zap",
    inDock: true,
    roles: STAFF,
    element: <GateConsolePage />,
  },
  {
    id: "parking-sessions",
    group: "parking",
    path: ROUTES.PARKING_SESSIONS,
    label: "Lịch sử ra/vào",
    title: "Lịch sử check-in/check-out",
    icon: "clock",
    inDock: true,
    roles: ADMIN,
    element: <ParkingSessionsPage />,
  },
  {
    id: "cameras",
    group: "parking",
    path: ROUTES.CAMERAS,
    label: "Camera",
    title: "Cấu hình camera",
    icon: "zap",
    inDock: true,
    roles: ADMIN,
    element: <CamerasPage />,
  },
  {
    id: "parking-monitor",
    group: "parking",
    path: ROUTES.PARKING_MONITOR,
    label: "Giám sát đậu xe",
    title: "Giám sát trật tự đậu xe",
    icon: "scan",
    inDock: true,
    roles: STAFF,
    element: <ParkingMonitorPage />,
  },
  {
    id: "parking-violations",
    group: "parking",
    path: ROUTES.PARKING_VIOLATIONS,
    label: "Vi phạm đậu xe",
    title: "Vi phạm đậu xe",
    icon: "alert",
    inDock: true,
    roles: STAFF,
    element: <ParkingViolationsPage />,
  },
  {
    id: "parking-zones",
    group: "parking",
    path: ROUTES.PARKING_ZONES,
    label: "Vùng giám sát",
    title: "Cấu hình vùng giám sát",
    icon: "pin",
    inDock: true,
    roles: ADMIN,
    element: <ParkingZonesPage />,
  },

  {
    id: "vehicles",
    group: "vehicles",
    path: ROUTES.VEHICLES,
    label: "Phương tiện",
    title: "Quản lý phương tiện",
    icon: "car",
    inDock: true,
    roles: ADMIN,
    element: <VehiclesPage />,
  },
  {
    id: "rfid-card-manage",
    group: "vehicles",
    path: ROUTES.RFID_CARD_MANAGE,
    label: "Thẻ RFID",
    title: "Quản lý thẻ RFID",
    icon: "card",
    inDock: true,
    roles: STAFF,
    element: <RfidCardManagePage />,
  },
  {
    id: "rfid-card-issuance",
    group: "vehicles",
    path: ROUTES.RFID_CARD_ISSUANCE,
    label: "Cấp thẻ theo đợt",
    title: "Đợt đăng ký & cấp thẻ RFID",
    icon: "ticket",
    inDock: true,
    roles: STAFF,
    element: <RfidCardIssuancePage />,
  },

  {
    id: "users",
    group: "people",
    path: ROUTES.USERS,
    label: "Tài khoản",
    title: "Quản lý tài khoản người dùng",
    icon: "users",
    inDock: true,
    roles: ADMIN,
    element: <UsersPage />,
  },
  {
    id: "shift",
    group: "people",
    path: ROUTES.SHIFT,
    label: "Lịch trực bảo vệ",
    title: "Lịch trực bảo vệ",
    icon: "cal",
    inDock: true,
    roles: ADMIN,
    element: <ShiftsPage />,
  },
  {
    id: "my-shifts",
    group: "people",
    path: ROUTES.MY_SHIFTS,
    label: "Lịch trực của tôi",
    title: "Lịch trực của tôi",
    icon: "cal",
    inDock: true,
    roles: [UserRole.SECURITY],
    element: <MyShiftsPage />,
  },

  {
    id: "reputation-complaints",
    group: "reputation",
    path: ROUTES.REPUTATION_COMPLAINTS,
    label: "Khiếu nại",
    title: "Khiếu nại uy tín",
    icon: "flag",
    inDock: true,
    badge: true,
    roles: STAFF,
    element: <ComplaintsPage />,
  },
  {
    id: "reputation-ledger",
    group: "reputation",
    path: ROUTES.REPUTATION_LEDGER,
    label: "Sổ uy tín",
    title: "Sổ uy tín",
    icon: "book",
    inDock: true,
    roles: ADMIN,
    element: <ReputationLedgerPage />,
  },

  {
    id: "transactions",
    group: "finance",
    path: ROUTES.TRANSACTIONS,
    label: "Giao dịch",
    title: "Quản lý giao dịch",
    icon: "wallet",
    inDock: true,
    roles: ADMIN,
    element: <TransactionsPage />,
  },
  {
    id: "packages",
    group: "finance",
    path: ROUTES.PACKAGES,
    label: "Gói dịch vụ",
    title: "Quản lý gói dịch vụ",
    icon: "ticket",
    inDock: true,
    roles: ADMIN,
    element: <PackagesPage />,
  },

  {
    id: "account",
    group: "personal",
    path: ROUTES.ACCOUNT,
    label: "Tài khoản của tôi",
    title: "Tài khoản",
    icon: "user",
    inPill: true,
    inDock: true,
    element: <AccountPage />,
  },

  {
    id: "settings",
    group: "system",
    path: ROUTES.SETTINGS,
    label: "Cài đặt",
    title: "Cài đặt",
    icon: "gear",
    inDock: true,
    element: <SettingsPage />,
  },
  {
    id: "system-config",
    group: "system",
    path: ROUTES.SYSTEM_CONFIG,
    label: "Cấu hình hệ thống",
    title: "Cấu hình hệ thống",
    icon: "edit",
    inDock: true,
    roles: ADMIN,
    element: <SystemConfigPage />,
  },
  {
    id: "pricing-rules",
    group: "system",
    path: ROUTES.PRICING_RULES,
    label: "Biểu giá gửi xe",
    title: "Biểu giá gửi xe",
    icon: "wallet",
    inDock: true,
    roles: ADMIN,
    element: <PricingRulesPage />,
  },
  {
    id: "system-parameters",
    group: "system",
    path: ROUTES.SYSTEM_PARAMETERS,
    label: "Tham số kỹ thuật",
    title: "Tham số kỹ thuật",
    icon: "terminal",
    inDock: true,
    roles: ADMIN,
    element: <SystemParametersPage />,
  },
  {
    id: "face-access-log",
    group: "system",
    path: ROUTES.FACE_ACCESS_LOG,
    label: "Nhật ký xem ảnh",
    title: "Nhật ký xem ảnh khuôn mặt",
    icon: "shield",
    inDock: true,
    roles: ADMIN,
    element: <FaceAccessLogPage />,
  },
  {
    id: "lost-vehicles",
    group: "parking",
    path: ROUTES.LOST_VEHICLES,
    label: "Báo mất xe",
    title: "Báo mất xe",
    icon: "alert",
    inDock: true,
    roles: STAFF,
    element: <LostVehiclesPage />,
  },
  {
    id: "system-health",
    group: "system",
    path: ROUTES.SYSTEM_HEALTH,
    label: "Tình trạng hệ thống",
    title: "Tình trạng hệ thống",
    icon: "zap",
    inDock: true,
    roles: ADMIN,
    element: <SystemHealthPage />,
  },
  {
    id: "gate-audit-log",
    group: "system",
    path: ROUTES.GATE_AUDIT_LOG,
    label: "Nhật ký can thiệp",
    title: "Nhật ký can thiệp cổng",
    icon: "flag",
    inDock: true,
    roles: ADMIN,
    element: <GateAuditLogPage />,
  },
  {
    id: "notification-test",
    group: "system",
    path: ROUTES.NOTIFICATION_TEST,
    label: "Gửi thông báo",
    title: "Gửi thông báo",
    icon: "bell",
    inDock: true,
    roles: ADMIN,
    element: <NotificationTestPage />,
  },
  {
    id: "dev-parking-flow",
    group: "system",
    path: ROUTES.DEV_PARKING_FLOW,
    label: "Test luồng gửi xe",
    title: "Test luồng gửi xe",
    icon: "zap",
    roles: ADMIN,
    element: <DevParkingFlowPage />,
  },
];

/**
 * Lọc SCREENS theo role của người đang đăng nhập - dùng trong router.tsx cho cả sinh route
 * lẫn dựng nav/dock/⌘K (đều đọc chung 1 danh sách qua AppShell), nhờ vậy 1 chỗ lọc là đủ.
 * Màn không khai `roles` thì mọi role đã đăng nhập đều thấy được (giữ hành vi cũ).
 */
export function useVisibleScreens(): ScreenConfig[] {
  const role = useAuthStore((s) => s.user?.role);
  // Chấm đỏ trên menu: admin có đơn nghỉ chờ duyệt, bảo vệ có thông báo lịch trực chưa đọc
  const pendingLeaves = (usePendingLeaveCount().data?.count ?? 0) > 0;
  const unreadShifts = (useShiftNotifications().data ?? []).some((n) => !n.isRead);
  // Chấm đỏ khi còn vụ báo mất chưa kết luận
  const openLostReports = (useLostVehicleOpenCount(!!role && STAFF.includes(role)).data?.open ?? 0) > 0;
  return useMemo(
    () =>
      SCREENS.filter(
        (screen) => !screen.roles || (role && screen.roles.includes(role)),
      ).map((screen) => {
        if (screen.id === "shift") return { ...screen, badge: pendingLeaves };
        if (screen.id === "my-shifts") return { ...screen, badge: unreadShifts };
        if (screen.id === "lost-vehicles") return { ...screen, badge: openLostReports };
        return screen;
      }),
    [role, pendingLeaves, unreadShifts, openLostReports],
  );
}
