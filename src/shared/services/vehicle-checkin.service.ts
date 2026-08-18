import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  CreateParkingSessionPayload,
  ParkingSessionResponseDto,
} from '../models/parking-session.model';

// ============================================================
// Vehicle Checkin API Service
// ============================================================
export const vehicleCheckinService = {
  /** GET /vehicle-checkin/ping */
  ping: () =>
    http.get<{ status: string; module: string }>(API_ENDPOINTS.vehicleCheckin.ping),

  /** POST /vehicle-checkin/sessions (multipart/form-data) */
  createSession: (payload: CreateParkingSessionPayload) => {
    const formData = new FormData();
    formData.append('image', payload.image);
    if (payload.userId != null) {
      formData.append('userId', String(payload.userId));
    }

    return http.post<ParkingSessionResponseDto>(
      API_ENDPOINTS.vehicleCheckin.createSession,
      formData,
      // Không set 'Content-Type' thủ công: để axios/trình duyệt tự sinh đúng
      // 'multipart/form-data; boundary=...' cho FormData. Header mặc định của
      // httpClient là 'application/json' nên phải ghi đè thành undefined ở đây,
      // nếu không axios sẽ gửi sai Content-Type kèm body multipart.
      { headers: { 'Content-Type': undefined } }
    );
  },
};
