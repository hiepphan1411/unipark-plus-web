import type { ReactNode } from "react";
import { useMemo } from "react";
import { ShellButton } from "@shared/ui/layout";
import type { ShellScreen } from "@shared/ui/layout";
import { ROUTES } from "@shared/constants/api.constants";
import { UserRole } from "@shared/models/user.model";
import { useAuthStore } from "@shared/store/auth.store";
import { DashboardPage } from "@features/dashboard/ui/DashboardPage";
import { AccountPage } from "@features/account/ui/AccountPage";
import { RfidCardManagePage } from "@features/rfid-card-manage/ui/RfidCardManagePage";
import { GateConsolePage } from "@features/gate-monitor/ui/GateConsolePage";
import { NotificationTestPage } from "@features/notification-test/ui/NotificationTestPage";
import { ComplaintsPage } from "@features/reputation/ui/ComplaintsPage";
import { ReputationLedgerPage } from "@features/reputation/ui/ReputationLedgerPage";
import { SettingsPage } from "@features/settings/ui/SettingsPage";
import { ComingSoonPage } from "@features/shell/ui/ComingSoonPage";

// ============================================================
// NGUỒN DUY NHẤT khai báo màn hình chạy trong AppShell.
//
// Thêm màn mới = thêm MỘT phần tử vào SCREENS:
//   1. thêm route vào ROUTES (shared/constants/api.constants.ts)
//   2. thêm entry ở đây: path + label + title + subtitle + icon + element
//   3. bật inPill (nav giữa đỉnh) và/hoặc inDock (dock dưới đáy / sidebar trái)
// Router, PillNav, dock, tiêu đề trang và bảng lệnh ⌘K tự cập nhật theo.
//
// Thứ tự phần tử = thứ tự hiển thị trên nav. PillNav chỉ đẹp với tối đa 5-6 mục;
// mục thứ 7 trở đi nên để inDock.
// ============================================================
export interface ScreenConfig extends ShellScreen {
  /** Nội dung render trong <Outlet /> của AppShell */
  element: ReactNode;
  /** Chỉ hiện trên nav/dock và cho phép truy cập route nếu role hiện tại nằm trong danh sách này (bỏ trống = mọi role đã đăng nhập đều thấy) */
  roles?: UserRole[];
}

export const SCREENS: ScreenConfig[] = [
  {
    id: "dashboard",
    path: ROUTES.DASHBOARD,
    label: "Tổng quan",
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
        <ShellButton icon="plus" variant="ink">
          Thêm bãi xe
        </ShellButton>
      </>
    ),
  },
  {
    id: "explore",
    path: ROUTES.EXPLORE,
    label: "Tìm bãi",
    title: "Tìm bãi đỗ",
    subtitle:
      "Lọc theo khoảng cách, giá và số chỗ còn trống theo thời gian thực.",
    icon: "search",
    dockIcon: "pin",
    inPill: true,
    inDock: true,
    element: (
      <ComingSoonPage
        icon="pin"
        summary="Bản đồ bãi đỗ trong khuôn viên, lọc theo khoảng cách và số chỗ trống cập nhật realtime qua MQTT."
        pendingApis={[
          "GET /parking-lot",
          "GET /parking-lot/:id/availability",
          "WS /realtime/slots",
        ]}
      />
    ),
  },
  {
    id: "saved",
    path: ROUTES.SAVED,
    label: "Yêu thích",
    title: "Bãi yêu thích",
    subtitle: "Những điểm đỗ bạn lưu để giữ chỗ nhanh.",
    icon: "heart",
    inPill: true,
    element: (
      <ComingSoonPage
        icon="heart"
        summary="Danh sách bãi đã lưu, giữ chỗ nhanh trong một chạm."
        pendingApis={[
          "GET /user/favorites",
          "POST /user/favorites",
          "DELETE /user/favorites/:id",
        ]}
      />
    ),
  },
  {
    id: "alerts",
    path: ROUTES.ALERTS,
    label: "Thông báo",
    title: "Thông báo",
    subtitle: "Cảnh báo phiên đỗ, thanh toán và biến động chỗ trống.",
    icon: "bell",
    inPill: true,
    badge: true,
    element: (
      <ComingSoonPage
        icon="bell"
        summary="Trung tâm thông báo: sắp hết hạn phiên đỗ, thanh toán thất bại, bãi sắp đầy."
        pendingApis={["GET /notification", "PATCH /notification/:id/read"]}
      />
    ),
  },
  {
    id: "notification-test",
    path: ROUTES.NOTIFICATION_TEST,
    label: "Test thông báo",
    title: "Test thông báo",
    subtitle: "Gửi thông báo thử nghiệm đến người dùng để kiểm tra luồng realtime.",
    icon: "bell",
    inDock: true,
    roles: [UserRole.ADMIN],
    element: <NotificationTestPage />,
  },
  {
    id: "account",
    path: ROUTES.ACCOUNT,
    label: "Tài khoản",
    title: "Tài khoản",
    subtitle: "Hồ sơ, giao diện và phiên đăng nhập.",
    icon: "user",
    dockIcon: "wallet",
    inPill: true,
    inDock: true,
    element: <AccountPage />,
  },
  {
    id: "fleet",
    path: ROUTES.FLEET,
    label: "Xe của tôi",
    title: "Xe của tôi",
    subtitle: "Phương tiện đã khai báo và trạng thái thẻ RFID đi kèm.",
    icon: "car",
    inDock: true,
    element: (
      <ComingSoonPage
        icon="car"
        summary="Khai báo, sửa và gỡ phương tiện; gắn thẻ RFID cho từng xe."
        pendingApis={[
          "GET /vehicle-checkin/vehicles",
          "PATCH /vehicle-checkin/vehicles/:id",
        ]}
      />
    ),
  },
  {
    id: "shift",
    path: ROUTES.SHIFT,
    label: "Lịch trực",
    title: "Lịch trực",
    subtitle: "Ca trực của nhân viên giám sát tại từng cổng.",
    icon: "cal",
    inDock: true,
    element: (
      <ComingSoonPage
        icon="cal"
        summary="Xếp ca trực theo cổng, đổi ca và điểm danh."
        pendingApis={["GET /shift", "POST /shift/assign"]}
      />
    ),
  },
  {
    id: "guard",
    path: ROUTES.GUARD,
    label: "An ninh",
    title: "An ninh",
    subtitle: "Sự cố, xe lạ và các lượt vào bãi cần xem lại.",
    icon: "shield",
    inDock: true,
    element: (
      <ComingSoonPage
        icon="shield"
        summary="Nhật ký sự cố cổng, ảnh xe nghi vấn và phiên đỗ bất thường."
        pendingApis={["GET /security/incident", "POST /security/incident"]}
      />
    ),
  },
  {
    id: "rfid-card-manage",
    path: ROUTES.RFID_CARD_MANAGE,
    label: "Thẻ RFID",
    title: "Quản lý thẻ RFID",
    subtitle:
      "Gán thẻ vật lý cho tài khoản đã đăng ký, hoặc hủy thẻ khi thẻ mất được nhặt trả lại.",
    icon: "card",
    inDock: true,
    roles: [UserRole.SECURITY, UserRole.ADMIN],
    element: <RfidCardManagePage />,
  },
  {
    id: "gate-monitor",
    path: ROUTES.GATE_MONITOR,
    label: "Vào/Ra bãi",
    title: "Vào/Ra bãi theo cổng",
    subtitle:
      "Theo dõi trực tiếp ảnh camera vào/ra của cổng, xác nhận check-in/check-out ngay tại đây " +
      "(sửa tay biển số nếu AI nhận diện sai).",
    icon: "zap",
    inDock: true,
    roles: [UserRole.SECURITY, UserRole.ADMIN],
    element: <GateConsolePage />,
  },
  {
    id: "reputation-complaints",
    path: ROUTES.REPUTATION_COMPLAINTS,
    label: "Khiếu nại uy tín",
    title: "Khiếu nại uy tín",
    subtitle: "Xử lý vi phạm được phát hiện từ camera và khiếu nại của người dùng.",
    icon: "flag",
    inDock: true,
    roles: [UserRole.SECURITY, UserRole.ADMIN],
    element: <ComplaintsPage />,
  },
  {
    id: "reputation-ledger",
    path: ROUTES.REPUTATION_LEDGER,
    label: "Sổ uy tín",
    title: "Sổ uy tín",
    subtitle: "Tra cứu lịch sử cộng/trừ điểm uy tín trên toàn hệ thống.",
    icon: "book",
    inDock: true,
    roles: [UserRole.ADMIN],
    element: <ReputationLedgerPage />,
  },
  {
    id: "settings",
    path: ROUTES.SETTINGS,
    label: "Cài đặt",
    title: "Cài đặt hệ thống",
    subtitle: "Cấu hình bãi, giá vé và ngưỡng nhận diện biển số.",
    icon: "gear",
    inDock: true,
    element: <SettingsPage />,
  },
];

/**
 * Lọc SCREENS theo role của người đang đăng nhập - dùng trong router.tsx cho cả sinh route
 * lẫn dựng nav/dock/⌘K (đều đọc chung 1 danh sách qua AppShell), nhờ vậy 1 chỗ lọc là đủ.
 * Màn không khai `roles` thì mọi role đã đăng nhập đều thấy được (giữ hành vi cũ).
 */
export function useVisibleScreens(): ScreenConfig[] {
  const role = useAuthStore((s) => s.user?.role);
  return useMemo(
    () =>
      SCREENS.filter(
        (screen) => !screen.roles || (role && screen.roles.includes(role)),
      ),
    [role],
  );
}
