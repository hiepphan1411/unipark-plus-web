import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  AdminDashboardDto,
  AdminDashboardParams,
  GuardDashboardDto,
} from '../models/dashboard.model';

// ============================================================
// Dashboard API Service
// ============================================================
export const dashboardService = {
  /** GET /dashboard/admin?days= hoặc ?from=&to= - Admin */
  getAdmin: (params: AdminDashboardParams) =>
    http.get<AdminDashboardDto>(API_ENDPOINTS.dashboard.admin, { params }),

  /** GET /dashboard/guard - Bảo vệ/Admin */
  getGuard: () => http.get<GuardDashboardDto>(API_ENDPOINTS.dashboard.guard),
};
