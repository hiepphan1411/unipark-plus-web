// ============================================================
// Bảng màu chart - ECharts cần giá trị màu JS nên khai ở đây thay vì class Tailwind.
// Giữ cố định qua mọi theme (chỉ đổi bậc sáng/tối) để màu luôn bám theo đại lượng,
// không đổi theo màu nhấn của theme. Đã chạy validator CVD trên nền #ffffff và #0f172a.
// ============================================================

/** Màu phân loại theo thứ tự cố định - series thứ n luôn dùng slot n */
export const CATEGORICAL = {
  light: ['#2a78d6', '#eb6834', '#1baf7a'],
  dark: ['#3987e5', '#d95926', '#199e70'],
} as const;

/** Mức độ vi phạm - bảng trạng thái dành riêng, luôn đi kèm nhãn chữ */
export const SEVERITY = {
  minor: '#fab219',
  moderate: '#ec835a',
  severe: '#d03b3b',
} as const;
