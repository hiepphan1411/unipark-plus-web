import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  CalibrationPayload,
  CalibrationPreview,
  MonitorZone,
  MonitorZonePayload,
  ParkingArea,
  ParkingAreaPayload,
  ParkingStats,
  ParkingViolation,
  ParkingViolationDetail,
  ParkingViolationList,
  ReviewPayload,
  ViolationQuery,
  ZoneSnapshot,
} from '../models/parking-monitor.model';

const P = API_ENDPOINTS.parkingMonitor;
// Chụp ảnh camera + gọi AI nên lâu hơn request thường
const SLOW = { timeout: 60_000 };

export const parkingMonitorService = {
  listAreas: () => http.get<ParkingArea[]>(P.areas),
  createArea: (payload: ParkingAreaPayload) => http.post<ParkingArea>(P.areas, payload),
  updateArea: (id: string, payload: Partial<ParkingAreaPayload>) => http.patch<ParkingArea>(`${P.areas}/${id}`, payload),
  deleteArea: (id: string) => http.delete<{ status: string }>(`${P.areas}/${id}`),

  listZones: (areaId?: string) => http.get<MonitorZone[]>(P.zones, { params: areaId ? { areaId } : undefined }),
  createZone: (payload: MonitorZonePayload) => http.post<MonitorZone>(P.zones, payload),
  updateZone: (id: string, payload: Partial<MonitorZonePayload>) => http.patch<MonitorZone>(P.zone(id), payload),
  deleteZone: (id: string) => http.delete<{ status: string }>(P.zone(id)),
  previewCalibration: (id: string, payload: CalibrationPayload) =>
    http.post<CalibrationPreview>(P.calibrationPreview(id), payload, SLOW),
  saveCalibration: (id: string, payload: CalibrationPayload) => http.put<CalibrationPreview>(P.calibration(id), payload, SLOW),
  captureReference: (id: string) => http.post<MonitorZone>(P.reference(id), undefined, SLOW),
  applyDriftFix: (id: string) => http.post<MonitorZone>(P.applyDriftFix(id)),
  analyzeNow: (id: string) => http.post<ZoneSnapshot>(P.analyzeNow(id), undefined, SLOW),
  exportConfig: (id: string) => http.get<unknown>(P.exportConfig(id)),

  matrix: (areaId?: string) => http.get<ZoneSnapshot[]>(P.matrix, { params: areaId ? { areaId } : undefined }),
  snapshot: (zoneId: string) => http.get<ZoneSnapshot>(P.snapshot(zoneId)),
  listViolations: (query: ViolationQuery) =>
    http.get<ParkingViolationList>(P.violations, {
      params: Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== '')),
    }),
  violation: (id: string) => http.get<ParkingViolationDetail>(P.violation(id)),
  review: (id: string, payload: ReviewPayload) => http.patch<ParkingViolation>(P.review(id), payload),
  stats: (from?: string, to?: string) => http.get<ParkingStats>(P.stats, { params: { from, to } }),
};
