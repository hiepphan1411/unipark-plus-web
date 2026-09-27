// ============================================================
// Nền hệ thống - bảng màu đơn sắc có sẵn cho trang Cài đặt.
// Mọi theme đều là theme sáng nên chỉ chọn tông nhạt để chữ (text-main) luôn đủ tương phản.
// ============================================================
export type BackgroundKind = 'default' | 'color' | 'image';

export interface BackgroundSwatch {
  name: string;
  value: string;
}

export const BACKGROUND_SWATCHES: BackgroundSwatch[] = [
  { name: 'Trắng', value: '#ffffff' },
  { name: 'Xám khói', value: '#f4f4f5' },
  { name: 'Đá', value: '#f5f5f4' },
  { name: 'Xanh đá', value: '#e2e8f0' },
  { name: 'Bạc hà', value: '#ecfdf5' },
  { name: 'Lá non', value: '#dcfce7' },
  { name: 'Trời', value: '#e0f2fe' },
  { name: 'Biển', value: '#dbeafe' },
  { name: 'Oải hương', value: '#ede9fe' },
  { name: 'Hồng phấn', value: '#fce7f3' },
  { name: 'Đào', value: '#ffe4e6' },
  { name: 'Kem', value: '#fef3c7' },
];

/** Ảnh nền được thu nhỏ trước khi lưu localStorage (giới hạn ~5MB/origin) */
export const BACKGROUND_IMAGE_MAX_SIDE = 1920;
export const BACKGROUND_IMAGE_MAX_UPLOAD_MB = 15;
