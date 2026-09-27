// ============================================================
// resolveApiErrorMessage - map lỗi axios (đặc biệt từ
// POST /vehicle-checkin/sessions) thành thông báo tiếng Việt
// dễ hiểu, dùng chung cho mọi nơi gọi API này.
// ============================================================
export function resolveApiErrorMessage(error: unknown): string {
  const axiosError = error as {
    response?: {
      data?: { message?: string; data?: { currentOwner?: { fullName: string | null; email: string } } };
      status?: number;
    };
  };
  const status = axiosError?.response?.status;
  const message = axiosError?.response?.data?.message;

  // Mã lỗi máy đọc từ BE -> câu tiếng Việt cho người dùng
  if (message === 'CARD_ALREADY_OWNED') {
    const owner = axiosError.response?.data?.data?.currentOwner;
    return `Thẻ đang được gán cho ${owner ? (owner.fullName ?? owner.email) : 'tài khoản khác'} - hãy hủy thẻ trước khi gán lại.`;
  }
  if (message === 'ACCOUNT_LOCKED') {
    return 'Tài khoản đã bị khóa. Liên hệ quản trị viên để được mở khóa.';
  }

  if (status === 422) {
    return message ?? 'Không đủ độ tin cậy nhận diện biển số (>= 0.8) để lưu lượt gửi xe.';
  }
  if (status === 503) {
    return message ?? 'AI service không phản hồi. Vui lòng thử lại sau.';
  }
  if (status === 400) {
    return message ?? 'Thiếu ảnh xe. Vui lòng chọn ảnh trước khi xác nhận.';
  }
  return typeof message === 'string' ? message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
}
