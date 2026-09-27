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
    searchAccounts: '/auth/search-accounts',
  },
  vehicleCheckin: {
    ping: '/vehicle-checkin/ping',
    createSession: '/vehicle-checkin/sessions',
    rfidCards: '/vehicle-checkin/rfid-cards',
    assignRfidCard: '/vehicle-checkin/rfid-cards/assign',
    vehicleByPlate: '/vehicle-checkin/vehicles/by-plate',
    checkinManualOverride: '/vehicle-checkin/checkin/manual-override',
    checkoutManualOverride: '/vehicle-checkin/checkout/manual-override',
    gates: '/vehicle-checkin/gates',
  },
  notification: {
    send: '/notifications/send',
  },
  users: {
    list: '/auth/users',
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
  GUARD: '/guard',
  RFID_CARD_MANAGE: '/rfid-card-manage',
  GATE_MONITOR: '/gate-monitor',
  SETTINGS: '/settings',
  NOTIFICATION_TEST: '/notification-test',
  REPUTATION_COMPLAINTS: '/reputation-complaints',
  REPUTATION_LEDGER: '/reputation-ledger',

  ERROR: '/error',
  NOT_FOUND: '*',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
