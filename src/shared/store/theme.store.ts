import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemeId, UiStyle } from '../constants/theme.constants';
import {
  DEFAULT_THEME,
  DEFAULT_UI_STYLE,
  THEME_PALETTES,
  iosColorsOf,
  resolvePalette,
  withAlpha,
} from '../constants/theme.constants';

// ============================================================
// Theme Store - màu nhấn (themeId) + phong cách sáng/tối (uiStyle), giống Cài đặt bên mobile
// ============================================================
interface ThemeState {
  themeId: ThemeId;
  uiStyle: UiStyle;
}

interface ThemeActions {
  setTheme: (id: ThemeId) => void;
  setUiStyle: (style: UiStyle) => void;
  /** Ghi lại CSS variable theo state hiện tại (gọi khi app mount) */
  applyTheme: () => void;
}

type ThemeStore = ThemeState & ThemeActions;

/**
 * Ghi CSS variable lên <html>. Ba nhóm biến:
 *  - `--color-*` : biến nguồn của token Tailwind (bg-page, text-main, bg-brand...) và của các màn
 *                  còn đọc thẳng `var(--color-...)` (IoT simulator).
 *  - `--up-*`    : biến nguồn cho token mới (elevated, faint, trạng thái, ink). Đặt tên khác
 *                  `--color-*` để `@theme inline` trong index.css không tham chiếu vòng.
 *  - class `dark` + `color-scheme`: để biến thể `dark:` và thanh cuộn/ô nhập gốc của trình duyệt
 *                  đổi theo.
 */
function applyThemeCssVars(id: ThemeId, style: UiStyle): void {
  const isDark = style === 'dark';
  const palette = resolvePalette(id, style);
  const ios = iosColorsOf(style);
  const root = document.documentElement;
  const set = (name: string, value: string) => root.style.setProperty(name, value);

  // Màu nhấn
  set('--color-primary', palette.primary);
  set('--color-primary-dark', palette.primaryDark);
  set('--color-primary-alpha', withAlpha(palette.primary, isDark ? 0.2 : 0.12));
  set('--color-primary-light', withAlpha(palette.primary, isDark ? 0.32 : 0.22));
  set('--color-on-primary', palette.onPrimary);
  set('--up-brand-tint', THEME_PALETTES[id]?.primaryLight ?? palette.primaryLight);
  set('--up-brand-base', palette.glassBase);
  set('--up-brand-deep', palette.glassDeep);

  // Nền, chữ, vạch kẻ theo hệ màu iOS
  set('--color-bg-page', ios.bg);
  set('--color-bg-card', ios.card);
  set('--color-surface', ios.card);
  set('--up-elevated', ios.elevated);
  set('--color-bg-accent', ios.fill);
  set('--color-text-main', ios.label);
  set('--color-text-body', ios.body);
  set('--color-text-muted', ios.secondary);
  set('--up-faint', ios.tertiary);
  set('--color-border-subtle', ios.separator);
  set('--color-border-gray', ios.strong);
  set('--color-divider', ios.separator);
  set('--border-color', ios.separator);
  set('--label-color', ios.label);
  set('--text-color', ios.body);
  set('--text-muted', ios.secondary);

  // Màu trạng thái: chế độ tối dùng bản sáng hơn như iOS
  const status = { success: ios.green, warning: ios.orange, danger: ios.red, info: ios.blue };
  for (const [name, color] of Object.entries(status)) {
    set(`--up-${name}`, color);
    set(`--color-${name}`, color);
    set(`--color-${name}-alpha`, withAlpha(color, isDark ? 0.2 : 0.12));
  }
  set('--up-yellow', ios.yellow);
  set('--up-indigo', ios.indigo);
  set('--up-purple', ios.purple);

  // "Ink": lớp tối của tooltip/nhãn nổi - ở chế độ tối nâng lên xám để không chìm vào nền đen
  set('--up-ink', isDark ? '#3a3a3c' : '#1c1c1e');
  set('--up-ink-soft', isDark ? '#48484a' : '#2c2c2e');
  set('--up-ink-line', isDark ? '#545458' : '#3a3a3c');
  set('--up-on-ink', '#ffffff');
  set('--up-ink-accent', resolvePalette(id, 'dark').primary);

  root.dataset.theme = id;
  root.dataset.ui = style;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ios.bg);
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set, get) => ({
      themeId: DEFAULT_THEME,
      uiStyle: DEFAULT_UI_STYLE,

      setTheme: (themeId) => {
        applyThemeCssVars(themeId, get().uiStyle);
        set({ themeId });
      },

      setUiStyle: (uiStyle) => {
        applyThemeCssVars(get().themeId, uiStyle);
        set({ uiStyle });
      },

      applyTheme: () => {
        const { themeId, uiStyle } = get();
        applyThemeCssVars(themeId, uiStyle);
      },
    }),
    {
      name: 'unipark-theme',
      version: 1,
      // Bản 0 chỉ có themeId (theme 'liquid-glass' từng là cả nền kính lẫn màu xanh iOS)
      migrate: (persisted) => {
        const old = (persisted ?? {}) as Partial<ThemeState>;
        return {
          themeId: old.themeId && old.themeId in THEME_PALETTES ? old.themeId : DEFAULT_THEME,
          uiStyle: old.uiStyle === 'dark' ? 'dark' : DEFAULT_UI_STYLE,
        } as ThemeState;
      },
      partialize: (state) => ({ themeId: state.themeId, uiStyle: state.uiStyle }),
      onRehydrateStorage: () => (state) => {
        if (state) applyThemeCssVars(state.themeId, state.uiStyle);
      },
    },
  ),
);

/** Ghi biến ngay khi nạp module - tránh chớp nền sáng trước khi React mount ở chế độ tối */
applyThemeCssVars(useThemeStore.getState().themeId, useThemeStore.getState().uiStyle);

export const selectThemeId = (s: ThemeStore) => s.themeId;
export const selectUiStyle = (s: ThemeStore) => s.uiStyle;
export const selectSetTheme = (s: ThemeStore) => s.setTheme;
export const selectSetUiStyle = (s: ThemeStore) => s.setUiStyle;
