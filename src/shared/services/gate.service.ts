import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type { GateResponseDto } from '../models/gate.model';

export const gateService = {
  listGates: () => http.get<GateResponseDto[]>(API_ENDPOINTS.vehicleCheckin.gates),
};
