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
  /** GET /admin/rfid-cards/:cardUid - dùng chung cho tab Gán thẻ và Hủy thẻ */
  lookup: (cardUid: string) =>
    http.get<RfidCardLookupResponseDto>(
      `${API_ENDPOINTS.vehicleCheckin.rfidCards}/${encodeURIComponent(cardUid)}`
    ),

  /** POST /admin/rfid-cards/assign - thẻ đang thuộc người khác trả 409 CARD_ALREADY_OWNED */
  assign: (payload: AssignRfidCardPayload) =>
    http.post<RfidCardAssignResponseDto>(API_ENDPOINTS.vehicleCheckin.assignRfidCard, payload),

  /** DELETE /admin/rfid-cards/:cardUid - thu hồi thẻ, ghi lịch sử */
  revoke: (cardUid: string) =>
    http.delete<{ status: string }>(
      `${API_ENDPOINTS.vehicleCheckin.rfidCards}/${encodeURIComponent(cardUid)}`
    ),
};
