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
  monitoring: {
    health: '/monitoring/health',
  },
  lostVehicle: {
    base: '/lost-vehicle-reports',
    staff: '/lost-vehicle-reports/staff',
    openCount: '/lost-vehicle-reports/open-count',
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
    gateAudit: '/vehicle-checkin/gate-audit',
    gateAuditVerify: '/vehicle-checkin/gate-audit/verify',
    gates: '/vehicle-checkin/gates',
    slots: '/vehicle-checkin/slots',
    activeSessions: '/vehicle-checkin/parking-sessions/active',
  },
  notification: {
    send: '/notifications/send',
    list: '/notifications',
    read: (id: string) => `/notifications/${id}/read`,
    readAll: '/notifications/read-all',
    wsNamespace: '/ws/notification',
  },
  users: {
    list: '/auth/users',
  },
  pricingRules: '/config/pricing-rules',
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
    businessConfig: '/system/business-config',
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

  // Giám sát trật tự đậu xe: cấu hình (ADMIN), ma trận ô + vi phạm (STAFF)
  parkingMonitor: {
    areas: '/parking-monitor/areas',
    zones: '/parking-monitor/zones',
    zone: (id: string) => `/parking-monitor/zones/${id}`,
    calibrationPreview: (id: string) => `/parking-monitor/zones/${id}/calibration/preview`,
    calibration: (id: string) => `/parking-monitor/zones/${id}/calibration`,
    reference: (id: string) => `/parking-monitor/zones/${id}/reference`,
    applyDriftFix: (id: string) => `/parking-monitor/zones/${id}/apply-drift-fix`,
    analyzeNow: (id: string) => `/parking-monitor/zones/${id}/analyze-now`,
    exportConfig: (id: string) => `/parking-monitor/zones/${id}/export-config`,
    snapshot: (id: string) => `/parking-monitor/zones/${id}/snapshot`,
    matrix: '/parking-monitor/matrix',
    violations: '/parking-monitor/violations',
    violation: (id: string) => `/parking-monitor/violations/${id}`,
    review: (id: string) => `/parking-monitor/violations/${id}/review`,
    stats: '/parking-monitor/stats',
    wsNamespace: '/ws/parking-monitor',
  },

  // Khách vãng lai: khuôn mặt + biển số thay thẻ RFID (STAFF)
  walkIn: {
    config: '/vehicle-checkin/walk-in/config',
    start: (direction: 'entry' | 'exit') => `/vehicle-checkin/walk-in/${direction}/start`,
    cancel: (direction: 'entry' | 'exit') => `/vehicle-checkin/walk-in/${direction}/cancel`,
    cash: (sessionId: string | number) => `/vehicle-checkin/walk-in/sessions/${sessionId}/cash`,
    paymentHint: '/vehicle-checkin/walk-in/payment-hint',
    faceAccess: '/vehicle-checkin/walk-in/face-access',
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

export const ROUTES = {
  HOME: '/',

  // Public - nằm ngoài AppShell
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',

  // Protected - nằm trong AppShell, khai chi tiết ở src/app/navigation.tsx
  DASHBOARD: '/dashboard',
  ACCOUNT: '/account',
  SHIFT: '/shift',
  MY_SHIFTS: '/my-shifts',
  RFID_CARD_MANAGE: '/rfid-card-manage',
  RFID_CARD_ISSUANCE: '/rfid-card-issuance',
  GATE_MONITOR: '/gate-monitor',
  SETTINGS: '/settings',
  SYSTEM_PARAMETERS: '/system-parameters',
  SYSTEM_CONFIG: '/system-config',
  PRICING_RULES: '/pricing-rules',
  FACE_ACCESS_LOG: '/face-access-log',
  GATE_AUDIT_LOG: '/gate-audit-log',
  LOST_VEHICLES: '/lost-vehicles',
  SYSTEM_HEALTH: '/system-health',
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
  PARKING_MONITOR: '/parking-monitor',
  PARKING_VIOLATIONS: '/parking-violations',
  PARKING_ZONES: '/parking-zones',

  ERROR: '/error',
  NOT_FOUND: '*',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
