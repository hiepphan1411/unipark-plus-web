import type { GateAuditLogEntry } from './gate-audit.model';

// Khớp core: vehicle-checkin/util/lost-vehicle.constants.ts
export type LostVehicleStatus = 'OPEN' | 'INVESTIGATING' | 'FOUND' | 'CONFIRMED_LOST' | 'CANCELLED';
export type LostSessionState = 'IN_LOT' | 'LEFT' | 'NO_SESSION';
export type LostEventAction =
  | 'CREATED'
  | 'HOLD_PLACED'
  | 'ASSIGNED'
  | 'NOTE'
  | 'EXIT_BLOCKED'
  | 'FOUND'
  | 'CONFIRMED_LOST'
  | 'CANCELLED'
  | 'HOLD_RELEASED';

export const OPEN_LOST_STATUSES: readonly LostVehicleStatus[] = ['OPEN', 'INVESTIGATING'];

export interface LostVehicleEvent {
  id: string;
  action: LostEventAction;
  actionLabel: string;
  actorName: string | null;
  note: string | null;
  createdAt: string;
}

export interface LostVehicleSession {
  id: string;
  status: string;
  entryPlate: string;
  exitPlate: string | null;
  entryTime: string;
  exitTime: string | null;
  entryMethod: string | null;
  exitMethod: string | null;
}

export interface LostVehicleReport {
  id: string;
  code: string;
  plate: string;
  status: LostVehicleStatus;
  statusLabel: string;
  sessionState: LostSessionState;
  sessionStateLabel: string;
  holdActive: boolean;
  description: string;
  reporterName: string | null;
  reporterPhone: string | null;
  reportedViaApp: boolean;
  assignedName: string | null;
  resolution: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  session: LostVehicleSession | null;
  events: LostVehicleEvent[];
}

export interface LostVehicleReportDetail extends LostVehicleReport {
  owner: { id: number; fullName: string | null; email: string; phoneNumber: string | null } | null;
  evidence:
    | (LostVehicleSession & {
        entryImage: string | null;
        exitImage: string | null;
        gateOverrides: GateAuditLogEntry[];
      })
    | null;
  recentSessions: LostVehicleSession[];
}

export interface CreateStaffLostReportPayload {
  plate: string;
  reporterName: string;
  reporterPhone: string;
  description: string;
}

export interface ResolveLostReportPayload {
  outcome: 'FOUND' | 'CONFIRMED_LOST';
  resolution: string;
}
