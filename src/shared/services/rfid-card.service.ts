import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  AssignRfidCardPayload,
  RfidCardAssignResponseDto,
  RfidCardLookupResponseDto,
} from '../models/rfid-card.model';

// ============================================================
// RfidCard API Service
// ============================================================
export const rfidCardService = {
  /** GET /vehicle-checkin/rfid-cards/:cardUid - dùng chung cho tab Gán thẻ và Hủy thẻ */
  lookup: (cardUid: string) =>
    http.get<RfidCardLookupResponseDto>(
      `${API_ENDPOINTS.vehicleCheckin.rfidCards}/${encodeURIComponent(cardUid)}`
    ),

  /** POST /vehicle-checkin/rfid-cards/assign */
  assign: (payload: AssignRfidCardPayload) =>
    http.post<RfidCardAssignResponseDto>(API_ENDPOINTS.vehicleCheckin.assignRfidCard, payload),

  /** DELETE /vehicle-checkin/rfid-cards/:cardUid - hủy thẻ, gỡ liên kết chủ sở hữu */
  revoke: (cardUid: string) =>
    http.delete<{ status: string }>(
      `${API_ENDPOINTS.vehicleCheckin.rfidCards}/${encodeURIComponent(cardUid)}`
    ),
};
