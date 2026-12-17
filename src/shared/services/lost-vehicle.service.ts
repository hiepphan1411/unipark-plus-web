import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  CreateStaffLostReportPayload,
  LostVehicleReport,
  LostVehicleReportDetail,
  LostVehicleStatus,
  ResolveLostReportPayload,
} from '../models/lost-vehicle.model';

const E = API_ENDPOINTS.lostVehicle;

export const lostVehicleService = {
  list: (status?: LostVehicleStatus) =>
    http.get<LostVehicleReport[]>(E.base, { params: status ? { status } : {} }),
  openCount: () => http.get<{ open: number }>(E.openCount),
  detail: (id: string) => http.get<LostVehicleReportDetail>(`${E.base}/${id}`),
  createForStaff: (payload: CreateStaffLostReportPayload) =>
    http.post<LostVehicleReportDetail>(E.staff, payload),
  assign: (id: string) => http.post<LostVehicleReportDetail>(`${E.base}/${id}/assign`),
  addNote: (id: string, note: string) => http.post<LostVehicleReportDetail>(`${E.base}/${id}/notes`, { note }),
  resolve: (id: string, payload: ResolveLostReportPayload) =>
    http.post<LostVehicleReportDetail>(`${E.base}/${id}/resolve`, payload),
};
