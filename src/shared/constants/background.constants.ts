// ============================================================
// Nền hệ thống - bảng màu đơn sắc và ảnh phong cảnh có sẵn cho trang Cài đặt.
// Bảng màu là tông nhạt; ở chế độ tối AppShell chỉ giữ sắc độ, pha vào nền đen.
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

export interface BackgroundPreset {
  id: string;
  name: string;
  /** Ảnh ban ngày hợp Liquid Glass, ảnh đêm hợp chế độ tối */
  scheme: 'light' | 'dark';
  src: string;
  thumb: string;
}

// Cùng bộ ảnh nền trang chủ bên mobile (assets/images/hero), chép sang public/backgrounds
const preset = (id: string, name: string): BackgroundPreset => ({
  id,
  name,
  scheme: id.startsWith('night') ? 'dark' : 'light',
  src: `/backgrounds/${id}.jpg`,
  thumb: `/backgrounds/${id}-thumb.jpg`,
});

export const DEFAULT_BACKGROUND_IMAGE = '/backgrounds/sunset-rooftop.jpg';
/** Độ phủ mặc định lên ảnh - ảnh tối và nhiều chi tiết nên cần lớp phủ dày để chữ vẫn đọc được */
export const DEFAULT_BACKGROUND_DIM = 60;

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  preset('sunset-rooftop', 'Hoàng hôn'),
  preset('day-tea', 'Đồi chè'),
  preset('day-bay', 'Vịnh xanh'),
  preset('day-karst', 'Hang Múa'),
  preset('day-terraces', 'Ruộng bậc thang'),
  preset('day-mountains', 'Núi Tây Bắc'),
  preset('day-coast', 'Bờ biển'),
  preset('night-milkyway', 'Ngân Hà'),
  preset('night-saigon', 'Sài Gòn'),
  preset('night-hoian', 'Phố Hội'),
  preset('night-aurora', 'Cực quang'),
  preset('night-forest', 'Rừng thông'),
  preset('night-lake', 'Hồ đêm'),
];

/** Ảnh nền được thu nhỏ trước khi lưu localStorage (giới hạn ~5MB/origin) */
export const BACKGROUND_IMAGE_MAX_SIDE = 1920;
export const BACKGROUND_IMAGE_MAX_UPLOAD_MB = 15;
