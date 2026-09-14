// ============================================================
// accountInitials - chữ cái đầu họ tên (hoặc email) để hiện trong avatar tròn,
// dùng chung ở kết quả tìm tài khoản (tab Gán thẻ) và thông tin chủ thẻ (tab Hủy thẻ).
// ============================================================
export function accountInitials(source: string): string {
  return source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}
