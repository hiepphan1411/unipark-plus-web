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
  },
  vehicleCheckin: {
    ping: '/vehicle-checkin/ping',
    createSession: '/vehicle-checkin/sessions',
  },
} as const;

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
  VEHICLE_CHECKIN: '/vehicle-checkin',
  // Guard
  GUARD_DASHBOARD: '/guard',
  PARKING_MONITOR: '/guard/monitor',
  MANUAL_GATE: '/guard/manual-gate',
  VIOLATION_ALERTS: '/guard/violations',
  COMPLAINTS: '/guard/complaints',
  GUEST_PARKING: '/guard/guests',

  // Admin
  ADMIN_DASHBOARD: '/admin',
  PRICING: '/admin/pricing',
  CAMERA_CONFIG: '/admin/cameras',
  ACTIVE_SESSIONS: '/admin/sessions',
  USER_MANAGEMENT: '/admin/users',
  RFID_MANAGEMENT: '/admin/rfid',
  REPUTATION: '/admin/reputation',
  TRANSACTIONS: '/admin/transactions',
  SYSTEM_LOGS: '/admin/logs',
  REPORTS: '/admin/reports',

  SETTINGS: '/settings',

  ERROR: '/error',
  NOT_FOUND: '*',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
