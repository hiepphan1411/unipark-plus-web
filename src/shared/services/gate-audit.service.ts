import { http } from '../data-access/http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type { GateAuditChainStatus, GateAuditLogEntry, GateAuditQuery } from '../models/gate-audit.model';

const E = API_ENDPOINTS.vehicleCheckin;

export const gateAuditService = {
  list: (query: GateAuditQuery) => http.get<GateAuditLogEntry[]>(E.gateAudit, { params: query }),
  verify: () => http.get<GateAuditChainStatus>(E.gateAuditVerify),
};
