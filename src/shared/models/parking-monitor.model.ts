// ============================================================
// Giám sát trật tự đậu xe - khớp DTO của module parking-monitor ở unipark-plus-core
// ============================================================

export type Vec2 = [number, number];
export type DetectorMode = 'auto' | 'yolo' | 'background';

export interface MonitorRules {
  angleToleranceDeg: number;
  lateralTolerance: number;
  outsideTolerance: number;
  pdiLevel2: number;
  pdiLevel3: number;
  twoSlotRatio: number;
  aisleTolerance: number;
  settleSeconds: number;
  confirmM: number;
  confirmN: number;
  minResultant: number;
  graceSeconds: number;
  reminderBeforeSeconds: number;
  sampleIntervalSeconds: number;
  fastIntervalSeconds: number;
  idleIntervalSeconds: number;
  identifyMinScore: number;
  identifyMargin: number;
  forcedOverlap: number;
  driftShiftPx: number;
  driftCheckMinutes: number;
  recidivismCount: number;
}

export interface ZoneGrid {
  rows: number;
  cols: number;
  rowGapCm: number;
  rowHeadingsDeg: number[];
  disabledCells: number[];
}

export interface GridCell {
  index: number;
  row: number;
  col: number;
  polygon: Vec2[];
  headingDeg: number;
  disabled: boolean;
}

export interface ParkingArea {
  id: string;
  code: string;
  name: string;
  description: string | null;
  defaultRules: Partial<MonitorRules> | null;
  isActive: boolean;
  zoneCount: number;
  createdAt: string;
}

export interface ParkingAreaPayload {
  code: string;
  name: string;
  description?: string;
  defaultRules?: Partial<MonitorRules>;
  isActive?: boolean;
}

export interface MonitorZone {
  id: string;
  areaId: string;
  areaName: string;
  code: string;
  name: string;
  cameraId: string | null;
  cameraCode: string | null;
  imageQuad: Vec2[] | null;
  lengthCm: number;
  depthCm: number;
  grid: ZoneGrid;
  cells: GridCell[];
  vehicleLengthCm: number;
  vehicleWidthCm: number;
  cameraFootCm: Vec2 | null;
  detector: DetectorMode;
  angleGain: number;
  rules: Partial<MonitorRules> | null;
  effectiveRules: MonitorRules;
  hasReferenceImage: boolean;
  referenceCapturedAt: string | null;
  calibratedAt: string | null;
  driftShiftPx: number | null;
  hasDriftSuggestion: boolean;
  isActive: boolean;
}

export interface MonitorZonePayload {
  areaId: string;
  code: string;
  name: string;
  cameraId?: string;
  lengthCm?: number;
  depthCm?: number;
  grid?: Partial<ZoneGrid>;
  vehicleLengthCm?: number;
  vehicleWidthCm?: number;
  cameraFootCm?: Vec2 | null;
  detector?: DetectorMode;
  angleGain?: number;
  rules?: Partial<MonitorRules>;
  isActive?: boolean;
}

export interface CheckSegment {
  a: Vec2;
  b: Vec2;
  distanceCm: number;
}

export interface CalibrationPayload {
  imageQuad: Vec2[];
  lengthCm: number;
  depthCm: number;
  grid: ZoneGrid;
  checkSegments?: CheckSegment[];
}

export interface CalibrationPreview {
  overlayImage: string;
  birdseyeImage: string;
  checks: { distanceCm: number; measuredCm: number; errorCm: number }[];
  maxErrorCm: number | null;
  homography: number[][];
}

export type CellState = 'EMPTY' | 'OK' | 'TRACKING' | 'WARNED' | 'PENDING_REVIEW' | 'PENALIZED' | 'DISABLED';
export type TrackState = 'ARRIVING' | 'PARKED_OK' | 'SUSPECTED' | 'CONFIRMED' | 'CLOSED';

export interface ZoneAlert {
  type: 'DRIFT' | 'MISALIGNED' | 'CAMERA_OFFLINE' | 'AI_ERROR';
  message: string;
}

export interface ZoneSnapshot {
  zoneId: string;
  zoneCode: string;
  zoneName: string;
  areaId: string;
  areaName: string;
  analyzedAt: string;
  detector: string;
  brightness: number;
  processingMs: number;
  cameraOnline: boolean;
  paused: boolean;
  lengthCm: number;
  depthCm: number;
  rows: number;
  cols: number;
  cells: { index: number; row: number; col: number; state: CellState; dTheta: number | null; violationId: string | null }[];
  vehicles: {
    trackId: string;
    cellIndex: number | null;
    state: TrackState;
    footprint: Vec2[];
    headingDeg: number;
    dTheta: number | null;
    pdi: number;
    level: number;
    reliable: boolean;
    stationarySeconds: number;
    violationId: string | null;
  }[];
  alerts: ZoneAlert[];
  freeCells: number;
  lostCells: number;
  overlayImage: string | null;
  birdseyeImage: string | null;
}

export type ParkingViolationStatus =
  | 'WARNED'
  | 'PENDING_REVIEW'
  | 'RESOLVED_BY_USER'
  | 'VEHICLE_LEFT'
  | 'PENALIZED'
  | 'DISMISSED'
  | 'UNIDENTIFIED';

export type ViolationReason = 'ANGLE' | 'LATERAL' | 'OUTSIDE' | 'TWO_SLOTS' | 'AISLE' | 'NO_PARKING';

export interface ViolationMeasurement {
  dTheta: number;
  signedDev: number;
  lateral: number;
  outside: number;
  neighbor: number;
  aisle: number;
  noParking: boolean;
  pdi: number;
  headingDeg: number;
}

export interface ParkingViolation {
  id: string;
  status: ParkingViolationStatus;
  reason: ViolationReason | null;
  summary: string | null;
  level: number | null;
  zoneId: string;
  zoneName: string;
  areaName: string;
  gridRow: number | null;
  gridCol: number | null;
  cellLabel: string | null;
  plateText: string | null;
  userId: number | null;
  userName: string | null;
  identifyConfidence: number | null;
  forced: boolean;
  detected: ViolationMeasurement | null;
  finalPdi: number | null;
  points: number | null;
  detectedAt: string;
  deadlineAt: string | null;
  resolvedAt: string | null;
  reputationEventId: string | null;
  note: string | null;
}

export interface IdentifyCandidate {
  sessionId: string;
  vehicleId: number;
  userId: number | null;
  plate: string;
  entryTime: string;
  score: number;
  ocrScore: number;
  timeScore: number;
}

export interface ParkingViolationDetail extends ParkingViolation {
  evidenceImage: string | null;
  evidenceBirdseye: string | null;
  finalImage: string | null;
  plateImage: string | null;
  candidates: IdentifyCandidate[];
}

export interface ParkingViolationList {
  items: ParkingViolation[];
  total: number;
  page: number;
  limit: number;
}

export interface ViolationQuery {
  status?: ParkingViolationStatus;
  zoneId?: string;
  areaId?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

export interface ReviewPayload {
  action: 'ASSIGN' | 'DISMISS';
  sessionId?: string;
  userId?: number;
  note?: string;
}

export interface ParkingStats {
  from: string;
  to: string;
  total: number;
  selfResolvedRate: number;
  byStatus: { status: ParkingViolationStatus; count: number }[];
  heatmap: { zoneId: string; zoneName: string; hour: number; count: number }[];
}
