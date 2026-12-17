import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type { SystemHealth } from '../models/system-health.model';

export const systemHealthService = {
  get: () => http.get<SystemHealth>(API_ENDPOINTS.monitoring.health),
};
