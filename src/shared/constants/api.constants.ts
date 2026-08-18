// ============================================================
// API Constants
// ============================================================
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    logout: '/auth/logout',
    logoutAll: '/auth/logout-all',
    refresh: '/auth/refresh',
    me: '/auth/me',
    ping: '/auth/ping',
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
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  VEHICLE_CHECKIN: '/vehicle-checkin',
  ERROR: '/error',
  NOT_FOUND: '*',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
