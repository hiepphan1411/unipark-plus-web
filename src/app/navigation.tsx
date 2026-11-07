import type { ReactNode } from "react";
import { useMemo } from "react";
import { ShellButton } from "@shared/ui/layout";
import type { NavGroup, ShellScreen } from "@shared/ui/layout";
import { ROUTES } from "@shared/constants/api.constants";
import { UserRole } from "@shared/models/user.model";
import { useAuthStore } from "@shared/store/auth.store";
import { DashboardPage } from "@features/dashboard/ui/DashboardPage";
import { AccountPage } from "@features/account/ui/AccountPage";
import { RfidCardManagePage } from "@features/rfid-card-manage/ui/RfidCardManagePage";
import { RfidCardIssuancePage } from "@features/rfid-card-issuance/ui/RfidCardIssuancePage";
import { ComingSoonPage } from "@features/shell/ui/ComingSoonPage";
import { GateConsolePage } from "@features/gate-monitor/ui/GateConsolePage";
import { NotificationTestPage } from "@features/notification-test/ui/NotificationTestPage";
import { DevParkingFlowPage } from "@features/dev-parking-flow/ui/DevParkingFlowPage";
import { ComplaintsPage } from "@features/reputation/ui/ComplaintsPage";
import { ReputationLedgerPage } from "@features/reputation/ui/ReputationLedgerPage";
import { SettingsPage } from "@features/settings/ui/SettingsPage";
import { SystemParametersPage } from "@features/system-parameters/ui/SystemParametersPage";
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
import { WalkInPage } from "@features/walk-in/ui/WalkInPage";

// ============================================================
// NGUỒN DUY NHẤT khai báo màn hình chạy trong AppShell.
//
// Thêm màn mới = thêm MỘT phần tử vào SCREENS:
//   1. thêm route vào ROUTES (shared/constants/api.constants.ts)
//   2. thêm entry ở đây: path + label + title + subtitle + icon + element + group
//   3. bật inPill (mở sẵn thành tab) và/hoặc inDock (hiện trên menu sidebar/dock)
// Router, menu, tiêu đề trang và bảng lệnh ⌘K tự cập nhật theo.
//
// Menu tổ chức dạng cây thư mục theo ĐỐI TƯỢNG nghiệp vụ (NAV_GROUPS): mỗi màn thuộc
// nhóm của đối tượng nó quản lý. Thứ tự phần tử trong nhóm = thứ tự hiển thị.
// ============================================================
export interface ScreenConfig extends ShellScreen {
  /** Nội dung render trong <Outlet /> của AppShell */
  element: ReactNode;
  /** Chỉ hiện trên nav/dock và cho phép truy cập route nếu role hiện tại nằm trong danh sách này (bỏ trống = mọi role đã đăng nhập đều thấy) */
  roles?: UserRole[];
}

const ADMIN = [UserRole.ADMIN];
const STAFF = [UserRole.SECURITY, UserRole.ADMIN];
const MEMBERS = [UserRole.STUDENT, UserRole.LECTURER];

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
  // ---------- Tổng quan ----------
  {
    id: "dashboard",
    group: "overview",
    path: ROUTES.DASHBOARD,
    label: "Dashboard",
    title: "Tổng quan",
    subtitle: "Tình trạng toàn hệ thống bãi đỗ trong 24 giờ gần nhất.",
    icon: "home",
    dockIcon: "chart",
    inPill: true,
    inDock: true,
    element: <DashboardPage />,
    actions: (
      <>
        <ShellButton icon="clock">Hôm nay</ShellButton>
        <ShellButton icon="plus" variant="primary">
          Thêm bãi xe
        </ShellButton>
      </>
    ),
  },
  {
    id: "reports",
    group: "overview",
    path: ROUTES.REPORTS,
    label: "Báo cáo thống kê",
    title: "Báo cáo thống kê",
    subtitle: "Doanh thu theo ngày/tuần/tháng, vi phạm theo loại và lưu lượng xe theo giờ - xuất được CSV.",
    icon: "book",
    inDock: true,
    roles: ADMIN,
    element: <ReportsPage />,
  },

  // ---------- Vận hành bãi xe ----------
  {
    // Màn gộp check-in/check-out theo cổng (thay màn "Vào bãi thủ công" cũ)
    id: "gate-monitor",
    group: "parking",
    path: ROUTES.GATE_MONITOR,
    label: "Vào/Ra bãi",
    title: "Vào/Ra bãi theo cổng",
    subtitle:
      "Theo dõi trực tiếp ảnh camera vào/ra của cổng, xác nhận check-in/check-out ngay tại đây " +
      "(sửa tay biển số nếu AI nhận diện sai).",
    icon: "zap",
    inDock: true,
    roles: STAFF,
    element: <GateConsolePage />,
  },
  {
    // Khách vãng lai: khuôn mặt + biển số thay thẻ RFID
    id: "walk-in",
    group: "parking",
    path: ROUTES.WALK_IN,
    label: "Khách vãng lai",
    title: "Khách vãng lai",
    subtitle:
      "Check-in bằng khuôn mặt + biển số, check-out xác minh lại khuôn mặt rồi thanh toán QR - " +
      "lưu ảnh minh chứng cho mỗi lượt.",
    icon: "user",
    inDock: true,
    roles: STAFF,
    element: <WalkInPage />,
  },
  {
    id: "parking-sessions",
    group: "parking",
    path: ROUTES.PARKING_SESSIONS,
    label: "Lịch sử ra/vào",
    title: "Lịch sử check-in/check-out",
    subtitle: "Toàn bộ phiên gửi xe - lọc theo ngày, biển số, tài khoản; xem ảnh chụp lúc vào/ra.",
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
    subtitle: "Vai trò cổng vào/ra/giám sát, vẽ vùng ROI trên ảnh trực tiếp và ngưỡng góc lệch.",
    icon: "zap",
    inDock: true,
    roles: ADMIN,
    element: <CamerasPage />,
  },
  {
    // Giám sát trật tự đậu xe: ma trận ô realtime từ ESP32-CAM nhìn từng hàng đậu
    id: "parking-monitor",
    group: "parking",
    path: ROUTES.PARKING_MONITOR,
    label: "Giám sát đậu xe",
    title: "Giám sát trật tự đậu xe",
    subtitle:
      "Ma trận ô từng vùng cập nhật trực tiếp: xe đậu đúng, đang theo dõi, đang cảnh báo, đã trừ điểm - " +
      "kèm ảnh camera đã vẽ trục xe và góc lệch.",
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
    subtitle: "Cảnh báo, tự chỉnh, trừ điểm; xác định chủ xe khi AI chưa chắc. Heatmap vùng × giờ để tìm chỗ hay đậu lệch.",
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
    subtitle: "Nhà xe, vùng (1 camera, lưới ô ảo R×C), hiệu chỉnh 4 góc trên ảnh, ngưỡng góc/ân hạn, ảnh nền và chạy thử.",
    icon: "pin",
    inDock: true,
    roles: ADMIN,
    element: <ParkingZonesPage />,
  },
  {
    id: "guard",
    group: "parking",
    path: ROUTES.GUARD,
    label: "Sự cố an ninh",
    title: "An ninh",
    subtitle: "Sự cố, xe lạ và các lượt vào bãi cần xem lại.",
    icon: "shield",
    inDock: true,
    roles: [UserRole.SECURITY],
    element: (
      <ComingSoonPage
        icon="shield"
        summary="Nhật ký sự cố cổng, ảnh xe nghi vấn và phiên đỗ bất thường."
        pendingApis={["GET /security/incident", "POST /security/incident"]}
      />
    ),
  },

  // ---------- Phương tiện & thẻ ----------
  {
    id: "vehicles",
    group: "vehicles",
    path: ROUTES.VEHICLES,
    label: "Phương tiện",
    title: "Quản lý phương tiện",
    subtitle: "Xe đã đăng ký của SV/GV - tìm theo biển số hoặc chủ xe, sửa và xóa thông tin xe.",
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
    subtitle: "Gán/thu hồi thẻ cho tài khoản, xem thẻ chủ đang khoá hoặc đã báo mất và lịch sử thẻ.",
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
    subtitle: "Mở đợt đăng ký thẻ, duyệt yêu cầu từ app và quẹt thẻ vừa in để cấp cho sinh viên, giảng viên.",
    icon: "ticket",
    inDock: true,
    roles: STAFF,
    element: <RfidCardIssuancePage />,
  },

  // ---------- Người dùng & nhân sự ----------
  {
    id: "users",
    group: "people",
    path: ROUTES.USERS,
    label: "Tài khoản",
    title: "Quản lý tài khoản người dùng",
    subtitle: "Tìm kiếm, lọc sinh viên/giảng viên/bảo vệ; xem chi tiết, khóa/mở và thêm tài khoản.",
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
    subtitle: "Xếp ca theo tuần/tháng, xếp tự động bằng thuật toán tối ưu, duyệt đơn nghỉ, lặp lịch hằng tuần và thêm ca đột xuất.",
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
    subtitle: "Ca trực theo tháng, đơn xin nghỉ và thông báo khi lịch thay đổi.",
    icon: "cal",
    inDock: true,
    roles: [UserRole.SECURITY],
    element: <MyShiftsPage />,
  },

  // ---------- Uy tín & khiếu nại ----------
  {
    id: "reputation-complaints",
    group: "reputation",
    path: ROUTES.REPUTATION_COMPLAINTS,
    label: "Khiếu nại",
    title: "Khiếu nại uy tín",
    subtitle: "Vi phạm AI phát hiện và khiếu nại của người dùng chờ xác nhận, cập nhật theo thời gian thực.",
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
    subtitle: "Điểm uy tín của mọi người dùng và toàn bộ sự kiện cộng/trừ điểm - chỉ ghi thêm, không sửa hay xóa.",
    icon: "book",
    inDock: true,
    roles: ADMIN,
    element: <ReputationLedgerPage />,
  },

  // ---------- Tài chính ----------
  {
    id: "transactions",
    group: "finance",
    path: ROUTES.TRANSACTIONS,
    label: "Giao dịch",
    title: "Quản lý giao dịch",
    subtitle: "Nạp tiền, phí gửi xe, mua gói, hoàn tiền - lọc theo loại/trạng thái/thời gian.",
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
    subtitle: "Gói tháng cho sinh viên/giảng viên: giá, số ngày hiệu lực, ẩn/hiện trên app.",
    icon: "ticket",
    inDock: true,
    roles: ADMIN,
    element: <PackagesPage />,
  },

  // ---------- Cá nhân ----------
  {
    id: "account",
    group: "personal",
    path: ROUTES.ACCOUNT,
    label: "Tài khoản của tôi",
    title: "Tài khoản",
    subtitle: "Hồ sơ, giao diện và phiên đăng nhập.",
    icon: "user",
    inPill: true,
    inDock: true,
    element: <AccountPage />,
  },
  {
    id: "explore",
    group: "personal",
    path: ROUTES.EXPLORE,
    label: "Tìm bãi",
    title: "Tìm bãi đỗ",
    subtitle: "Lọc theo khoảng cách, giá và số chỗ còn trống theo thời gian thực.",
    icon: "search",
    dockIcon: "pin",
    inDock: true,
    roles: MEMBERS,
    element: (
      <ComingSoonPage
        icon="pin"
        summary="Bản đồ bãi đỗ trong khuôn viên, lọc theo khoảng cách và số chỗ trống cập nhật realtime qua MQTT."
        pendingApis={["GET /parking-lot", "GET /parking-lot/:id/availability", "WS /realtime/slots"]}
      />
    ),
  },
  {
    id: "saved",
    group: "personal",
    path: ROUTES.SAVED,
    label: "Yêu thích",
    title: "Bãi yêu thích",
    subtitle: "Những điểm đỗ bạn lưu để giữ chỗ nhanh.",
    icon: "heart",
    roles: MEMBERS,
    element: (
      <ComingSoonPage
        icon="heart"
        summary="Danh sách bãi đã lưu, giữ chỗ nhanh trong một chạm."
        pendingApis={["GET /user/favorites", "POST /user/favorites", "DELETE /user/favorites/:id"]}
      />
    ),
  },
  {
    id: "alerts",
    group: "personal",
    path: ROUTES.ALERTS,
    label: "Thông báo",
    title: "Thông báo",
    subtitle: "Cảnh báo phiên đỗ, thanh toán và biến động chỗ trống.",
    icon: "bell",
    badge: true,
    roles: MEMBERS,
    element: (
      <ComingSoonPage
        icon="bell"
        summary="Trung tâm thông báo: sắp hết hạn phiên đỗ, thanh toán thất bại, bãi sắp đầy."
        pendingApis={["GET /notification", "PATCH /notification/:id/read"]}
      />
    ),
  },
  {
    id: "fleet",
    group: "personal",
    path: ROUTES.FLEET,
    label: "Xe của tôi",
    title: "Xe của tôi",
    subtitle: "Phương tiện đã khai báo và trạng thái thẻ RFID đi kèm.",
    icon: "car",
    inDock: true,
    roles: MEMBERS,
    element: (
      <ComingSoonPage
        icon="car"
        summary="Khai báo, sửa và gỡ phương tiện; gắn thẻ RFID cho từng xe."
        pendingApis={["GET /vehicle-checkin/vehicles", "PATCH /vehicle-checkin/vehicles/:id"]}
      />
    ),
  },

  // ---------- Hệ thống ----------
  {
    id: "settings",
    group: "system",
    path: ROUTES.SETTINGS,
    label: "Cài đặt",
    title: "Cài đặt",
    subtitle: "Giao diện, menu điều hướng, thanh tab và cấu hình hệ thống.",
    icon: "gear",
    inDock: true,
    element: <SettingsPage />,
  },
  {
    id: "system-parameters",
    group: "system",
    path: ROUTES.SYSTEM_PARAMETERS,
    label: "Cấu hình hệ thống",
    title: "Cấu hình hệ thống",
    subtitle: "Quản lý các giá trị cấu hình hệ thống",
    icon: "terminal",
    inDock: true,
    roles: ADMIN,
    element: <SystemParametersPage />,
  },
  {
    id: "notification-test",
    group: "system",
    path: ROUTES.NOTIFICATION_TEST,
    label: "Gửi thông báo",
    title: "Gửi thông báo",
    subtitle: "Gửi thông báo đẩy tới một hoặc nhiều người dùng.",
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
    subtitle:
      "Chạy thử check-in / check-out trên 1 tài khoản: AI nhận diện, tính phí, gói, ví, phạt qua đêm, uy tín.",
    icon: "zap",
    inDock: true,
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
  return useMemo(
    () =>
      SCREENS.filter(
        (screen) => !screen.roles || (role && screen.roles.includes(role)),
      ).map((screen) => {
        if (screen.id === "shift") return { ...screen, badge: pendingLeaves };
        if (screen.id === "my-shifts") return { ...screen, badge: unreadShifts };
        return screen;
      }),
    [role, pendingLeaves, unreadShifts],
  );
}
