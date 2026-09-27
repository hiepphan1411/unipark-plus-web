import { http } from "../data-access/http.service";
import { API_ENDPOINTS } from "../constants/api.constants";
import type {
  CreateParkingSessionPayload,
  ManualCheckoutOverridePayload,
  ManualCheckoutOverrideResponseDto,
  ParkingSessionResponseDto,
} from "../models/parking-session.model";

// ============================================================
// Vehicle Checkin API Service
// ============================================================
export const vehicleCheckinService = {
  /** GET /vehicle-checkin/ping */
  ping: () =>
    http.get<{ status: string; module: string }>(
      API_ENDPOINTS.vehicleCheckin.ping,
    ),

  /** POST /vehicle-checkin/sessions (multipart/form-data) */
  createSession: (payload: CreateParkingSessionPayload) => {
    const formData = new FormData();
    formData.append("image", payload.image);
    if (payload.userId != null) {
      formData.append("userId", String(payload.userId));
    }

    return http.post<ParkingSessionResponseDto>(
      API_ENDPOINTS.vehicleCheckin.createSession,
      formData,
      { headers: { "Content-Type": undefined } },
    );
  },

  /** POST /vehicle-checkin/checkout/manual-override */
  manualCheckoutOverride: (payload: ManualCheckoutOverridePayload) =>
    http.post<ManualCheckoutOverrideResponseDto>(
      API_ENDPOINTS.vehicleCheckin.checkoutManualOverride,
      payload,
    ),
};
