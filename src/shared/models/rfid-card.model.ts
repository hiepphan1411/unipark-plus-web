// ============================================================
// RfidCard - khớp với BE dto/assign-rfid-card.dto.ts
// ============================================================
export interface RfidCardOwnerInfo {
  id: number;
  fullName: string | null;
  email: string;
  phoneNumber: string | null;
}

export interface AssignRfidCardPayload {
  cardUid: string;
  userId: number;
}

export interface RfidCardAssignResponseDto {
  cardUid: string;
  userId: number;
  isActive: boolean;
  assignedUserFullName: string | null;
  assignedUserEmail: string;
}

// Body lỗi 409 khi thẻ đang thuộc tài khoản khác còn hiệu lực - gán bị CHẶN HẲN,
// không có đường gán đè, phải hủy thẻ đó trước (xem RfidCardLookupResponseDto)
export interface RfidCardConflictError {
  errorCode: 'CARD_ALREADY_OWNED';
  message: string;
  currentOwner: RfidCardOwnerInfo;
}

// GET /vehicle-checkin/rfid-cards/:cardUid - tra cứu trạng thái 1 thẻ,
// dùng chung cho tab Gán thẻ (kiểm tra tự do trước khi tìm tài khoản) và tab Hủy thẻ
export interface RfidCardLookupResponseDto {
  cardUid: string;
  exists: boolean;
  isActive: boolean;
  /** null = thẻ đang tự do (chưa tồn tại, hoặc chủ cũ đã bị xoá tài khoản) - có thể gán ngay */
  owner: RfidCardOwnerInfo | null;
}
