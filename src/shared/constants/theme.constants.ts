// ============================================================
// Theme Definitions – lấy màu từ ems.student.fe theme-palette
// ============================================================
export type ThemeId =
  | 'nature'
  | 'luxury'
  | 'pastel'
  | 'sunset'
  | 'monochrome'
  | 'latte'
  | 'lavender'
  | 'solarized';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  nameDisplay?: string;
  desc: string;
  /** Primary accent color – dùng để render swatch */
  primary: string;
  /** Background color – dùng để render swatch */
  bg: string;
}

export interface ThemeColors {
  primary: string;
  primaryAlpha: string;
  bg: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
}

// ============================================================
// Color map (derived from THEME_COLORS in ems.student.fe)
// ============================================================
export const THEME_COLOR_MAP: Record<ThemeId, ThemeColors> = {
  nature: {
    primary: '#059669',
    primaryAlpha: 'rgba(5, 150, 105, 0.15)',
    bg: '#f0fdf4',
    surface: '#ffffff',
    text: '#064e3b',
    textSecondary: '#047857',
    border: '#dcfce7',
  },
  luxury: {
    primary: '#ca8a04',
    primaryAlpha: 'rgba(202, 138, 4, 0.15)',
    bg: '#faf8f5',
    surface: '#ffffff',
    text: '#1c1917',
    textSecondary: '#78716c',
    border: '#e7e5e4',
  },
  pastel: {
    primary: '#ec4899',
    primaryAlpha: 'rgba(236, 72, 153, 0.15)',
    bg: '#fff1f2',
    surface: '#ffffff',
    text: '#831843',
    textSecondary: '#be185d',
    border: '#fce7f3',
  },
  sunset: {
    primary: '#ea580c',
    primaryAlpha: 'rgba(234, 88, 12, 0.15)',
    bg: '#fff7ed',
    surface: '#ffffff',
    text: '#7c2d12',
    textSecondary: '#c2410c',
    border: '#ffedd5',
  },
  monochrome: {
    primary: '#18181b',
    primaryAlpha: 'rgba(24, 24, 27, 0.12)',
    bg: '#e4e4e7',
    surface: '#ffffff',
    text: '#09090b',
    textSecondary: '#52525b',
    border: '#d4d4d8',
  },
  latte: {
    primary: '#7b4e29',
    primaryAlpha: 'rgba(123, 78, 41, 0.15)',
    bg: '#faf9f7',
    surface: '#ffffff',
    text: '#3e2723',
    textSecondary: '#5d4037',
    border: '#f5f5f4',
  },
  lavender: {
    primary: '#7c3aed',
    primaryAlpha: 'rgba(124, 58, 237, 0.15)',
    bg: '#f5f3ff',
    surface: '#ffffff',
    text: '#2e1065',
    textSecondary: '#6d28d9',
    border: '#ede9fe',
  },
  solarized: {
    primary: '#b58900',
    primaryAlpha: 'rgba(181, 137, 0, 0.15)',
    bg: '#fdf6e3',
    surface: '#eee8d5',
    text: '#657b83',
    textSecondary: '#586e75',
    border: '#e8dfd2',
  },
};

// ============================================================
// Themes list – hiển thị trên UI
// ============================================================
export const APP_THEMES: ThemeDefinition[] = [
  {
    id: 'nature',
    name: 'Nature Green',
    desc: 'Thiên nhiên tươi mát',
    primary: '#059669',
    bg: '#f0fdf4',
  },
  {
    id: 'luxury',
    name: 'Luxury',
    desc: 'Sang trọng, đẳng cấp',
    primary: '#ca8a04',
    bg: '#faf8f5',
  },
  {
    id: 'pastel',
    name: 'Pastel Sweet',
    desc: 'Màu sắc sáng tạo, tươi vui',
    primary: '#ec4899',
    bg: '#fff1f2',
  },
  {
    id: 'sunset',
    name: 'Warm Sunset',
    desc: 'Màu cam ấm áp, nhiệt huyết',
    primary: '#ea580c',
    bg: '#fff7ed',
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    desc: 'Tối giản, không phân tâm',
    primary: '#18181b',
    bg: '#e4e4e7',
  },
  {
    id: 'latte',
    name: 'Latte / Coffee',
    desc: 'Màu nâu be mộc mạc',
    primary: '#7b4e29',
    bg: '#faf9f7',
  },
  {
    id: 'lavender',
    name: 'Lavender',
    desc: 'Tím nhẹ nhàng, thanh lịch',
    primary: '#7c3aed',
    bg: '#f5f3ff',
  },
  {
    id: 'solarized',
    name: 'Solarized Light',
    desc: 'Tone vàng cổ điển, dịu mắt',
    primary: '#b58900',
    bg: '#fdf6e3',
  },
];

export const DEFAULT_THEME: ThemeId = 'nature';
