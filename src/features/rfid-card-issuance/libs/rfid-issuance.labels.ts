import type { ChipTone } from '@shared/ui/Chip';
import type { RfidBatchStatus, RfidRequestStatus, RfidRequestType } from '@shared/models/admin.model';

// Nhãn tiếng Việt + tông màu cho trạng thái đợt/yêu cầu - dùng chung cho thẻ đợt, bảng và hộp thoại
export const BATCH_STATUS: Record<RfidBatchStatus, { label: string; tone: ChipTone }> = {
  UPCOMING: { label: 'Sắp mở', tone: 'info' },
  OPEN: { label: 'Đang mở', tone: 'success' },
  FULL: { label: 'Hết suất', tone: 'warning' },
  CLOSED: { label: 'Đã đóng', tone: 'neutral' },
};

export const REQUEST_STATUS: Record<RfidRequestStatus, { label: string; tone: ChipTone }> = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Chờ nhận thẻ', tone: 'info' },
  ISSUED: { label: 'Đã cấp thẻ', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'danger' },
  CANCELLED: { label: 'Đã huỷ', tone: 'neutral' },
};

export const REQUEST_TYPE_LABEL: Record<RfidRequestType, string> = {
  NEW: 'Cấp mới',
  REPLACEMENT: 'Cấp lại (mất thẻ)',
};
