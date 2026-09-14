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
  FLEET: '/fleet',
  SHIFT: '/shift',
  GUARD: '/guard',
  RFID_CARD_MANAGE: '/rfid-card-manage',
  SETTINGS: '/settings',

  ERROR: '/error',
  NOT_FOUND: '*',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
