// ============================================================
// Bảng màu chart - ECharts cần giá trị màu JS nên khai ở đây thay vì class Tailwind.
// Dùng màu hệ thống iOS (cùng bộ với mobile), cố định qua mọi màu nhấn để màu luôn bám theo
// đại lượng; chỉ đổi bậc sáng/tối theo chế độ Liquid Glass / Tối.
// ============================================================

/** Màu phân loại theo thứ tự cố định - series thứ n luôn dùng slot n (xanh, cam, lục iOS) */
export const CATEGORICAL = {
  light: ['#007aff', '#ff9500', '#34c759'],
  dark: ['#0a84ff', '#ff9f0a', '#30d158'],
} as const;

/** Mức độ vi phạm - vàng/cam/đỏ hệ thống, luôn đi kèm nhãn chữ */
export const SEVERITY = {
  light: { minor: '#ffcc00', moderate: '#ff9500', severe: '#ff3b30' },
  dark: { minor: '#ffd60a', moderate: '#ff9f0a', severe: '#ff453a' },
} as const;

export type SeverityColors = (typeof SEVERITY)['light' | 'dark'];
