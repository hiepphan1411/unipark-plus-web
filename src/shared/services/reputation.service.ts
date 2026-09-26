import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  AdminReputationEventDto,
  AdminUserScoreDto,
  ComplaintAction,
  ListComplaintsParams,
  ListReputationEventsParams,
  Paginated,
  StaffComplaintDto,
} from '../models/reputation.model';

// ============================================================
// Reputation API Service - màn Bảo vệ/Admin
// ============================================================
export const reputationService = {
  /** GET /reputation/complaints - Bảo vệ/Admin */
  listComplaints: (params: ListComplaintsParams) =>
    http.get<Paginated<StaffComplaintDto>>(API_ENDPOINTS.reputation.complaints, { params }),

  /** PATCH /reputation/complaints/:id/{accept|reject|escalate|admin-accept|admin-reject} */
  processComplaint: (id: string, action: ComplaintAction, ketQua?: string) =>
    http.patch<StaffComplaintDto>(
      `${API_ENDPOINTS.reputation.complaints}/${encodeURIComponent(id)}/${action}`,
      ketQua ? { ketQua } : {},
    ),

  /** GET /reputation/admin/events - Admin, chỉ đọc */
  listEvents: (params: ListReputationEventsParams) =>
    http.get<Paginated<AdminReputationEventDto>>(API_ENDPOINTS.reputation.adminEvents, {
      params,
    }),

  /** GET /reputation/admin/users/:userId/score - Admin */
  getUserScore: (userId: number, page = 1, limit = 10) =>
    http.get<AdminUserScoreDto>(API_ENDPOINTS.reputation.adminUserScore(userId), {
      params: { page, limit },
    }),
};
