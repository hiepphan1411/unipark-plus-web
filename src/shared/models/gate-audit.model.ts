// Khớp enum ở core: vehicle-checkin/util/gate-audit.constants.ts
export type GateOverrideReason =
  | 'PLATE_UNREADABLE'
  | 'LOST_CARD'
  | 'CARD_DAMAGED'
  | 'RESTRICTED_ACCOUNT'
  | 'DEVICE_FAULT'
  | 'OTHER';

export type OverrideIdentityProof = 'STUDENT_CARD' | 'NATIONAL_ID' | 'VEHICLE_REGISTRATION' | 'OWNER_APP';

export type GateAuditAction =
  | 'MANUAL_CHECKIN'
  | 'MANUAL_CHECKOUT'
  | 'EMERGENCY_SCAN_CHECKIN'
  | 'EMERGENCY_SCAN_CHECKOUT'
  | 'BARRIER_OPENED_LOCALLY';

/** Phần bắt buộc gửi kèm mọi lượt cho xe vào/ra bằng tay. */
export interface GateOverrideContext {
  reason: GateOverrideReason;
  note?: string;
  identityProof?: OverrideIdentityProof;
}

export const GATE_OVERRIDE_REASONS: { value: GateOverrideReason; label: string }[] = [
  { value: 'PLATE_UNREADABLE', label: 'AI không đọc được biển' },
  { value: 'LOST_CARD', label: 'Mất hoặc quên thẻ' },
  { value: 'CARD_DAMAGED', label: 'Thẻ hỏng' },
  { value: 'RESTRICTED_ACCOUNT', label: 'Hạng Hạn chế' },
  { value: 'DEVICE_FAULT', label: 'Lỗi thiết bị' },
  { value: 'OTHER', label: 'Khác' },
];

export const OVERRIDE_IDENTITY_PROOFS: { value: OverrideIdentityProof; label: string }[] = [
  { value: 'STUDENT_CARD', label: 'Thẻ sinh viên hoặc cán bộ' },
  { value: 'NATIONAL_ID', label: 'CCCD' },
  { value: 'VEHICLE_REGISTRATION', label: 'Giấy đăng ký xe' },
  { value: 'OWNER_APP', label: 'Ứng dụng UniPark+ của chủ xe' },
];

export const OVERRIDE_NOTE_MIN_LENGTH = 5;

// GET /vehicle-checkin/gate-audit
export interface GateAuditLogEntry {
  id: string;
  chainSeq: number;
  action: GateAuditAction;
  actionLabel: string;
  direction: 'entry' | 'exit';
  sessionId: string | null;
  plate: string | null;
  cardUid: string | null;
  ownerUserId: number | null;
  operatorUserId: number | null;
  operatorName: string | null;
  operatorRole: string | null;
  reason: GateOverrideReason | null;
  reasonLabel: string | null;
  identityProof: OverrideIdentityProof | null;
  identityProofLabel: string | null;
  note: string | null;
  ipAddress: string | null;
  occurredAt: string;
  rowHash: string;
}

export interface GateAuditQuery {
  action?: GateAuditAction;
  plate?: string;
}

// GET /vehicle-checkin/gate-audit/verify
export interface GateAuditChainStatus {
  ok: boolean;
  checked: number;
  headSeq: number | null;
  headHash: string | null;
  brokenAt?: { id: string; chainSeq: number; reason: string } | null;
  verifiedAt: string;
}
