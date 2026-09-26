import type {
  ComplaintSource,
  ComplaintStatus,
  ReputationEventType,
} from '@shared/models/reputation.model';

// Nhãn tiếng Việt + màu trạng thái dùng chung cho 2 màn uy tín
export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
  PENDING: 'Chờ xử lý',
  ESCALATED: 'Đã leo thang',
  ACCEPTED: 'Đã chấp nhận',
  REJECTED: 'Đã từ chối',
};

export const COMPLAINT_STATUS_TONE: Record<ComplaintStatus, string> = {
  PENDING: 'bg-warning/10 text-warning',
  ESCALATED: 'bg-info/10 text-info',
  ACCEPTED: 'bg-success/10 text-success',
  REJECTED: 'bg-danger/10 text-danger',
};

export const COMPLAINT_SOURCE_LABELS: Record<ComplaintSource, string> = {
  USER: 'Người dùng khiếu nại',
  SYSTEM_REVIEW: 'AI phát hiện',
};

export const EVENT_TYPE_LABELS: Record<ReputationEventType, string> = {
  VIOLATION_MINOR: 'Vi phạm mức 1',
  VIOLATION_MODERATE: 'Vi phạm mức 2',
  VIOLATION_SEVERE: 'Vi phạm mức 3',
  FRAUD_SUSPECTED: 'Nghi vấn gian lận',
  CHECKIN_CLEAN: 'Gửi xe đúng quy định',
  COMPLAINT_ACCEPTED: 'Hoàn điểm khiếu nại',
};

export const EVENT_TYPES = Object.keys(EVENT_TYPE_LABELS) as ReputationEventType[];

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatPoints(points: number): string {
  return points > 0 ? `+${points}` : String(points);
}
