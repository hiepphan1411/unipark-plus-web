import type { ChipTone } from '@shared/ui/Chip';
import type {
  CellState,
  DetectorMode,
  MonitorRules,
  ParkingViolation,
  ParkingViolationStatus,
  ViolationReason,
} from '@shared/models/parking-monitor.model';

export const VIOLATION_STATUS: Record<ParkingViolationStatus, { label: string; tone: ChipTone }> = {
  WARNED: { label: 'Đang cảnh báo', tone: 'warning' },
  PENDING_REVIEW: { label: 'Chờ bảo vệ xử lý', tone: 'info' },
  RESOLVED_BY_USER: { label: 'Đã tự chỉnh', tone: 'success' },
  VEHICLE_LEFT: { label: 'Xe đã rời đi', tone: 'neutral' },
  PENALIZED: { label: 'Đã trừ điểm', tone: 'danger' },
  DISMISSED: { label: 'Bỏ qua', tone: 'neutral' },
  UNIDENTIFIED: { label: 'Không có tài khoản', tone: 'neutral' },
};

export const awaitsPenalty = (v: Pick<ParkingViolation, 'status' | 'userId' | 'finalPdi'>) =>
  v.status === 'PENDING_REVIEW' && v.userId !== null && v.finalPdi !== null;

export function violationStatus(v: Pick<ParkingViolation, 'status' | 'userId' | 'finalPdi'>) {
  if (v.status !== 'PENDING_REVIEW') return VIOLATION_STATUS[v.status];
  return { ...VIOLATION_STATUS[v.status], label: awaitsPenalty(v) ? 'Chờ xác nhận trừ điểm' : 'Chờ xác định chủ xe' };
}

export const VIOLATION_REASON: Record<ViolationReason, string> = {
  ANGLE: 'Lệch góc',
  LATERAL: 'Lệch khỏi tâm ô',
  OUTSIDE: 'Tràn ra ngoài ô',
  TWO_SLOTS: 'Chiếm 2 ô',
  AISLE: 'Lấn lối đi',
  NO_PARKING: 'Đậu ô cấm',
};

// Ô trên ma trận: nền + chữ cho từng trạng thái (token màu, không hardcode)
export const CELL_STYLE: Record<CellState, { label: string; className: string }> = {
  EMPTY: { label: 'Trống', className: 'bg-accent text-faint' },
  OK: { label: 'Đúng', className: 'bg-success/18 text-success' },
  TRACKING: { label: 'Đang theo dõi', className: 'bg-info/15 text-info' },
  WARNED: { label: 'Đang cảnh báo', className: 'bg-warning/22 text-warning' },
  PENDING_REVIEW: { label: 'Chờ bảo vệ', className: 'bg-brand-soft text-brand' },
  PENALIZED: { label: 'Đã trừ điểm', className: 'bg-danger/18 text-danger' },
  DISABLED: { label: 'Ô cấm', className: 'bg-main/8 text-faint line-through' },
};

export const DETECTOR_LABEL: Record<DetectorMode, string> = {
  auto: 'Tự động (YOLO, thiếu thì trừ nền)',
  yolo: 'YOLO-seg (bãi thật)',
  background: 'Trừ nền (mô hình thu nhỏ)',
};

export interface RuleField {
  key: keyof MonitorRules;
  label: string;
  unit?: string;
  step: number;
  min: number;
  max: number;
}

// Nhóm ngưỡng hay chỉnh nhất hiện trước, nhóm nâng cao gấp lại
export const RULE_FIELDS_MAIN: RuleField[] = [
  { key: 'angleToleranceDeg', label: 'Góc lệch cho phép', unit: '°', step: 1, min: 1, max: 80 },
  { key: 'lateralTolerance', label: 'Lệch ngang cho phép (tỉ lệ nửa ô)', step: 0.05, min: 0.05, max: 2 },
  { key: 'outsideTolerance', label: 'Tràn ngoài ô cho phép (tỉ lệ)', step: 0.05, min: 0.01, max: 1 },
  { key: 'graceSeconds', label: 'Thời gian ân hạn', unit: 'giây', step: 30, min: 10, max: 7200 },
  { key: 'settleSeconds', label: 'Chờ xe đứng yên', unit: 'giây', step: 5, min: 0, max: 3600 },
  { key: 'sampleIntervalSeconds', label: 'Chu kỳ chụp', unit: 'giây', step: 1, min: 2, max: 600 },
];

export const RULE_FIELDS_ADVANCED: RuleField[] = [
  { key: 'pdiLevel2', label: 'PDI từ mức này là mức 2', step: 0.1, min: 1, max: 10 },
  { key: 'pdiLevel3', label: 'PDI từ mức này là mức 3', step: 0.1, min: 1, max: 20 },
  { key: 'twoSlotRatio', label: 'Chiếm ô kề coi là chiếm 2 ô', step: 0.05, min: 0.05, max: 1 },
  { key: 'aisleTolerance', label: 'Tỉ lệ lấn lối đi', step: 0.05, min: 0.01, max: 1 },
  { key: 'confirmM', label: 'Số mẫu lệch tối thiểu (m)', step: 1, min: 1, max: 20 },
  { key: 'confirmN', label: 'Trong số mẫu gần nhất (n)', step: 1, min: 1, max: 30 },
  { key: 'minResultant', label: 'Độ nhất quán góc tối thiểu', step: 0.05, min: 0, max: 1 },
  { key: 'reminderBeforeSeconds', label: 'Nhắc lần 2 trước hạn', unit: 'giây', step: 10, min: 0, max: 3600 },
  { key: 'fastIntervalSeconds', label: 'Chu kỳ chụp khi có cảnh báo', unit: 'giây', step: 1, min: 2, max: 600 },
  { key: 'idleIntervalSeconds', label: 'Chu kỳ chụp khi vùng yên', unit: 'giây', step: 5, min: 5, max: 3600 },
  { key: 'identifyMinScore', label: 'Điểm định danh tối thiểu', step: 0.05, min: 0, max: 1 },
  { key: 'identifyMargin', label: 'Cách biệt với ứng viên thứ 2', step: 0.05, min: 0, max: 1 },
  { key: 'forcedOverlap', label: 'Xe bên lấn ô coi là bị ép', step: 0.05, min: 0, max: 1 },
  { key: 'driftShiftPx', label: 'Ngưỡng camera xê dịch', unit: 'px', step: 1, min: 1, max: 200 },
  { key: 'driftCheckMinutes', label: 'Kiểm tra xê dịch mỗi', unit: 'phút', step: 5, min: 1, max: 1440 },
  { key: 'recidivismCount', label: 'Tái phạm trong 30 ngày thì tăng mức', unit: 'lần', step: 1, min: 1, max: 50 },
];
