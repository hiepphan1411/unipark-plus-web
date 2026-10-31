// ============================================================
// API Constants
// ============================================================
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    loginVerifyDeviceOtp: '/auth/login/verify-device-otp',
    register: '/auth/register',
    logout: '/auth/logout',
    logoutAll: '/auth/logout-all',
    refresh: '/auth/refresh',
    me: '/auth/me',
    ping: '/auth/ping',
    accountLookup: '/auth/account-lookup',
    passwordResetSendOtp: '/auth/password-reset/send-otp',
    passwordResetComplete: '/auth/password-reset/complete',
    // Tìm tài khoản để gán thẻ - dùng API quản trị (Admin + Bảo vệ)
    searchAccounts: '/admin/users/search',
  },
  vehicleCheckin: {
    ping: '/vehicle-checkin/ping',
    createSession: '/vehicle-checkin/sessions',
    // Gán/thu hồi thẻ đi qua AdminModule (có lịch sử gán thẻ)
    rfidCards: '/admin/rfid-cards',
    assignRfidCard: '/admin/rfid-cards/assign',
    vehicleByPlate: '/vehicle-checkin/vehicles/by-plate',
    checkinManualOverride: '/vehicle-checkin/checkin/manual-override',
    checkoutManualOverride: '/vehicle-checkin/checkout/manual-override',
    gates: '/vehicle-checkin/gates',
    slots: '/vehicle-checkin/slots',
    activeSessions: '/vehicle-checkin/parking-sessions/active',
  },
  notification: {
    send: '/notifications/send',
    list: '/notifications',
    read: (id: string) => `/notifications/${id}/read`,
    readAll: '/notifications/read-all',
  },
  users: {
    list: '/auth/users',
  },
  admin: {
    users: '/admin/users',
    rfidCards: '/admin/rfid-cards',
    rfidCardBatches: '/admin/rfid-card-batches',
    rfidCardRequests: '/admin/rfid-card-requests',
    vehicles: '/admin/vehicles',
    packages: '/admin/packages',
    transactions: '/admin/transactions',
    sessions: '/admin/parking-sessions',
    cameras: '/admin/cameras',
    shifts: '/admin/shifts',
    reports: '/admin/reports',
    settings: '/system/settings',
    systemParameters: '/system/parameters',
  },
  guardShifts: {
    list: '/guard/shifts',
    status: '/guard/shifts/status',
    leaves: '/guard/shifts/leaves',
    leave: (id: string) => `/guard/shifts/leaves/${id}`,
  },
  dashboard: {
    admin: '/dashboard/admin',
    guard: '/dashboard/guard',
  },
  reputation: {
    complaints: '/reputation/complaints',
    adminEvents: '/reputation/admin/events',
    adminUserScore: (userId: number) => `/reputation/admin/users/${userId}/score`,
    wsNamespace: '/ws/reputation',
  },

  // Khách vãng lai: khuôn mặt + biển số thay thẻ RFID (STAFF)
  walkIn: {
    config: '/vehicle-checkin/walk-in/config',
    detection: '/vehicle-checkin/walk-in/detection',
    start: (direction: 'entry' | 'exit') => `/vehicle-checkin/walk-in/${direction}/start`,
    cancel: (direction: 'entry' | 'exit') => `/vehicle-checkin/walk-in/${direction}/cancel`,
  },

  // Trang test luồng gửi xe (chỉ ADMIN, BE chặn ở production)
  devFlow: {
    base: '/dev/parking-flow',
    wsNamespace: '/ws/dev-flow',
    walletBase: '/dev/wallet-flow',
    walletWsNamespace: '/ws/wallet',
  },
} as const;

// Namespace Socket.IO cho màn "Giám sát cổng" (backend core, khác AI service).
export const GATE_MONITOR_WS_NAMESPACE = '/ws/gate-monitor';

// ============================================================
// App Route Constants
// ============================================================
export const ROUTES = {
  HOME: '/',

  // Public - nằm ngoài AppShell
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',

  // Protected - nằm trong AppShell, khai chi tiết ở src/app/navigation.tsx
  DASHBOARD: '/dashboard',
  EXPLORE: '/explore',
  SAVED: '/saved',
  ALERTS: '/alerts',
  ACCOUNT: '/account',
  FLEET: '/fleet',
  SHIFT: '/shift',
  MY_SHIFTS: '/my-shifts',
  GUARD: '/guard',
  RFID_CARD_MANAGE: '/rfid-card-manage',
  RFID_CARD_ISSUANCE: '/rfid-card-issuance',
  GATE_MONITOR: '/gate-monitor',
  WALK_IN: '/walk-in',
  SETTINGS: '/settings',
  SYSTEM_PARAMETERS: '/system-parameters',
  NOTIFICATION_TEST: '/notification-test',
  DEV_PARKING_FLOW: '/dev-parking-flow',
  DEV_TOPUP_FLOW: '/dev-topup-flow',
  REPUTATION_COMPLAINTS: '/reputation-complaints',
  USERS: '/users',
  VEHICLES: '/vehicles',
  PACKAGES: '/packages',
  TRANSACTIONS: '/transactions',
  PARKING_SESSIONS: '/parking-sessions',
  CAMERAS: '/cameras',
  REPORTS: '/reports',
  REPUTATION_LEDGER: '/reputation-ledger',

  ERROR: '/error',
  NOT_FOUND: '*',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
