// ============================================================
// Theme của web - ĐỒNG BỘ với mobile (unipark-plus-mobile/src/core/config/theme/palettes.ts).
//
// Hai lớp độc lập:
//  - Phong cách (UiStyle): `liquid-glass` (nền sáng) hoặc `dark` (chế độ tối). Quyết định toàn
//    bộ nền, chữ, vạch kẻ theo hệ màu iOS.
//  - Màu nhấn (ThemeId): 9 bảng màu, chỉ đổi màu nút đặc, chữ liên kết, icon nhấn, mục đang chọn.
//    Nền và chữ KHÔNG nhuộm theo màu nhấn (bản cũ nhuộm xanh cả trang).
// Sửa màu ở đây thì sửa cả palettes.ts bên mobile để hai bên vẫn giống nhau.
// ============================================================
export type ThemeId =
  | 'nature'
  | 'luxury'
  | 'pastel'
  | 'sunset'
  | 'monochrome'
  | 'latte'
  | 'lavender'
  | 'solarized'
  | 'liquid-glass';

export type UiStyle = 'liquid-glass' | 'dark';

export interface ThemePalette {
  primary: string;
  /** Trạng thái nhấn/hover của nút đặc */
  primaryDark: string;
  /** Tông sáng - ô xem trước, hoa văn trên thẻ màu nhấn */
  primaryLight: string;
  /** Chữ/icon đặt trên nền primary */
  onPrimary: string;
  /** Tông tối của theme - đáy gradient khối lục giác của logo */
  glassBase: string;
  /** Tông tối nhất của theme - hoa văn thẻ màu nhấn, dấu cộng của logo */
  glassDeep: string;
  /** Màu nhấn thay thế ở chế độ tối: vài màu gốc quá tối trên nền đen (Monochrome đen tuyền) */
  dark: Pick<ThemePalette, 'primary' | 'primaryDark' | 'onPrimary'>;
}

export const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  nature: {
    primary: '#059669',
    primaryDark: '#047857',
    primaryLight: '#7ff0c4',
    onPrimary: '#ffffff',
    glassBase: '#062b21',
    glassDeep: '#041914',
    dark: { primary: '#10b981', primaryDark: '#059669', onPrimary: '#ffffff' },
  },
  luxury: {
    primary: '#ca8a04',
    primaryDark: '#a16207',
    primaryLight: '#fde68a',
    onPrimary: '#ffffff',
    glassBase: '#2b220a',
    glassDeep: '#1a1405',
    dark: { primary: '#d69e0b', primaryDark: '#ca8a04', onPrimary: '#ffffff' },
  },
  pastel: {
    primary: '#ec4899',
    primaryDark: '#be185d',
    primaryLight: '#fbcfe8',
    onPrimary: '#ffffff',
    glassBase: '#2e0a1c',
    glassDeep: '#1c0511',
    dark: { primary: '#f472b6', primaryDark: '#ec4899', onPrimary: '#ffffff' },
  },
  sunset: {
    primary: '#ea580c',
    primaryDark: '#c2410c',
    primaryLight: '#fed7aa',
    onPrimary: '#ffffff',
    glassBase: '#2d1206',
    glassDeep: '#1b0a03',
    dark: { primary: '#f97316', primaryDark: '#ea580c', onPrimary: '#ffffff' },
  },
  monochrome: {
    primary: '#18181b',
    primaryDark: '#09090b',
    primaryLight: '#d4d4d8',
    onPrimary: '#ffffff',
    glassBase: '#1c1c1f',
    glassDeep: '#0b0b0d',
    dark: { primary: '#f4f4f5', primaryDark: '#d4d4d8', onPrimary: '#18181b' },
  },
  latte: {
    primary: '#7b4e29',
    primaryDark: '#5d4037',
    primaryLight: '#e7d3bf',
    onPrimary: '#ffffff',
    glassBase: '#2a1b0f',
    glassDeep: '#180f08',
    dark: { primary: '#b07a4f', primaryDark: '#8d5d38', onPrimary: '#ffffff' },
  },
  lavender: {
    primary: '#7c3aed',
    primaryDark: '#6d28d9',
    primaryLight: '#ddd6fe',
    onPrimary: '#ffffff',
    glassBase: '#1f1038',
    glassDeep: '#130923',
    dark: { primary: '#8b5cf6', primaryDark: '#7c3aed', onPrimary: '#ffffff' },
  },
  solarized: {
    primary: '#b58900',
    primaryDark: '#8a6800',
    primaryLight: '#f5e6b3',
    onPrimary: '#ffffff',
    glassBase: '#2b2410',
    glassDeep: '#191507',
    dark: { primary: '#cb9a0c', primaryDark: '#b58900', onPrimary: '#ffffff' },
  },
  // Khoá 'liquid-glass' giữ nguyên để không hỏng cài đặt đã lưu; tên hiển thị là "iOS Blue"
  // cho khỏi trùng với phong cách Liquid Glass.
  'liquid-glass': {
    primary: '#007AFF',
    primaryDark: '#0056CC',
    primaryLight: '#64D2FF',
    onPrimary: '#ffffff',
    glassBase: '#1C1C1E',
    glassDeep: '#0A0A0C',
    dark: { primary: '#0A84FF', primaryDark: '#0071E3', onPrimary: '#ffffff' },
  },
};

/** Hệ màu iOS của một chế độ - cùng giá trị IOS_COLORS_LIGHT/DARK bên mobile. */
export interface IosColors {
  bg: string;
  card: string;
  /** Lớp nổi trên thẻ: menu, hộp thoại, con trượt của segmented */
  elevated: string;
  label: string;
  /** Chữ nội dung - nhạt hơn label một bậc để tiêu đề vẫn nổi */
  body: string;
  secondary: string;
  tertiary: string;
  separator: string;
  /** Vạch/viền đậm hơn separator (hover, khung ảnh) */
  strong: string;
  fill: string;
  red: string;
  orange: string;
  yellow: string;
  green: string;
  blue: string;
  indigo: string;
  purple: string;
}

export const IOS_COLORS_LIGHT: IosColors = {
  bg: '#f2f2f7',
  card: '#ffffff',
  elevated: '#ffffff',
  label: '#000000',
  body: '#1c1c1e',
  secondary: '#8e8e93',
  tertiary: '#c7c7cc',
  separator: 'rgba(60, 60, 67, 0.13)',
  strong: 'rgba(60, 60, 67, 0.26)',
  fill: 'rgba(120, 120, 128, 0.12)',
  red: '#ff3b30',
  orange: '#ff9500',
  yellow: '#ffcc00',
  green: '#34c759',
  blue: '#007aff',
  indigo: '#5856d6',
  purple: '#af52de',
};

// Nền đen tuyền, thẻ #1c1c1e, màu trạng thái sáng hơn bản sáng - theo màu hệ thống iOS
export const IOS_COLORS_DARK: IosColors = {
  bg: '#000000',
  card: '#1c1c1e',
  elevated: '#2c2c2e',
  label: '#ffffff',
  body: '#e5e5ea',
  secondary: '#98989f',
  tertiary: '#636366',
  separator: 'rgba(255, 255, 255, 0.13)',
  strong: 'rgba(255, 255, 255, 0.26)',
  fill: 'rgba(210, 210, 220, 0.12)',
  red: '#ff453a',
  orange: '#ff9f0a',
  yellow: '#ffd60a',
  green: '#30d158',
  blue: '#0a84ff',
  indigo: '#5e5ce6',
  purple: '#bf5af2',
};

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  desc: string;
  /** Màu nhấn gốc (bản sáng) - để vẽ ô màu xem trước */
  primary: string;
}

/** Danh sách màu nhấn hiển thị ở màn Tài khoản / đăng nhập - cùng thứ tự với mobile */
export const APP_THEMES: ThemeDefinition[] = (
  [
    { id: 'nature', name: 'Nature Green', desc: 'Thiên nhiên tươi mát' },
    { id: 'luxury', name: 'Luxury', desc: 'Sang trọng, đẳng cấp' },
    { id: 'pastel', name: 'Pastel Sweet', desc: 'Màu sắc sáng tạo, tươi vui' },
    { id: 'sunset', name: 'Warm Sunset', desc: 'Màu cam ấm áp, nhiệt huyết' },
    { id: 'monochrome', name: 'Monochrome', desc: 'Tối giản, không phân tâm' },
    { id: 'latte', name: 'Latte / Coffee', desc: 'Màu nâu be mộc mạc' },
    { id: 'lavender', name: 'Lavender', desc: 'Tím nhẹ nhàng, thanh lịch' },
    { id: 'solarized', name: 'Solarized Light', desc: 'Tone vàng cổ điển, dịu mắt' },
    { id: 'liquid-glass', name: 'iOS Blue', desc: 'Xanh hệ thống của iOS' },
  ] as const
).map((theme) => ({ ...theme, primary: THEME_PALETTES[theme.id].primary }));

export interface UiStyleDefinition {
  id: UiStyle;
  name: string;
}

export const UI_STYLES: UiStyleDefinition[] = [
  { id: 'liquid-glass', name: 'Liquid Glass' },
  { id: 'dark', name: 'Chế độ tối' },
];

export const DEFAULT_THEME: ThemeId = 'nature';
export const DEFAULT_UI_STYLE: UiStyle = 'liquid-glass';

/** Palette thực dùng: chế độ tối thay màu nhấn bằng bản sáng hơn của theme. */
export function resolvePalette(id: ThemeId, style: UiStyle): ThemePalette {
  const palette = THEME_PALETTES[id] ?? THEME_PALETTES[DEFAULT_THEME];
  return style === 'dark' ? { ...palette, ...palette.dark } : palette;
}

export function iosColorsOf(style: UiStyle): IosColors {
  return style === 'dark' ? IOS_COLORS_DARK : IOS_COLORS_LIGHT;
}

/** Pha màu hex với độ mờ - cho biến CSS và ECharts (chỉ nhận chuỗi màu). */
export function withAlpha(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  const full = normalized.length === 3 ? normalized.replace(/./g, '$&$&') : normalized;
  const int = parseInt(full, 16);
  return `rgba(${(int >> 16) & 255}, ${(int >> 8) & 255}, ${int & 255}, ${alpha})`;
}
