import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type { GateResponseDto } from '../models/gate.model';

// ============================================================
// GateService - GET /vehicle-checkin/gates, dùng cho màn hình gộp checkin/checkout để biết
// cặp camera vào/ra của gate đang hoạt động.
// ============================================================
export const gateService = {
  listGates: () => http.get<GateResponseDto[]>(API_ENDPOINTS.vehicleCheckin.gates),
};
