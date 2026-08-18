// ============================================================
// resolveApiErrorMessage - map lỗi axios (đặc biệt từ
// POST /vehicle-checkin/sessions) thành thông báo tiếng Việt
// dễ hiểu, dùng chung cho mọi nơi gọi API này.
// ============================================================
export function resolveApiErrorMessage(error: unknown): string {
  const axiosError = error as {
    response?: { data?: { message?: string }; status?: number };
  };
  const status = axiosError?.response?.status;
  const message = axiosError?.response?.data?.message;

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
