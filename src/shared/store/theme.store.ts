import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemeId } from '../constants/theme.constants';
import { DEFAULT_THEME, THEME_COLOR_MAP } from '../constants/theme.constants';

// ============================================================
// Theme Store
// ============================================================
interface ThemeState {
  themeId: ThemeId;
}

interface ThemeActions {
  setTheme: (id: ThemeId) => void;
  applyTheme: (id: ThemeId) => void;
}

type ThemeStore = ThemeState & ThemeActions;

/**
 * Áp dụng CSS variables lên :root.
 *
 * Hai nhóm biến:
 *  - `--color-*` : biến nguồn có sẵn từ trước, còn được đọc trực tiếp trong style inline
 *                  của các màn xác thực (Login/Register/Forgot).
 *  - `--up-*`    : biến nguồn cho các token Tailwind mới (ink/dot). Đặt tên khác
 *                  `--color-*` để `@theme inline` trong index.css không tham chiếu vòng.
 */
function applyThemeCssVars(id: ThemeId): void {
  const colors = THEME_COLOR_MAP[id];
  const root = document.documentElement;
  root.style.setProperty('--color-primary', colors.primary);
  root.style.setProperty('--color-primary-alpha', colors.primaryAlpha);
  root.style.setProperty('--color-primary-dark', colors.primary); // Use same for dark variant
  root.style.setProperty('--color-bg-page', colors.bg);
  root.style.setProperty('--color-bg-card', colors.surface);
  root.style.setProperty('--color-bg-accent', colors.bg);
  root.style.setProperty('--color-surface', colors.surface);
  root.style.setProperty('--color-text-main', colors.text);
  root.style.setProperty('--color-text-body', colors.text);
  root.style.setProperty('--color-text-muted', colors.textSecondary);
  root.style.setProperty('--color-border-subtle', colors.border);
  root.style.setProperty('--color-border-gray', colors.border);
  root.style.setProperty('--color-divider', colors.border);
  root.style.setProperty('--border-color', colors.border);
  root.style.setProperty('--label-color', colors.text);
  root.style.setProperty('--text-color', colors.text);
  root.style.setProperty('--text-muted', colors.textSecondary);

  // Bề mặt tối của shell + nền dot-grid
  root.style.setProperty('--up-ink', colors.ink);
  root.style.setProperty('--up-ink-soft', colors.inkSoft);
  root.style.setProperty('--up-ink-line', colors.inkLine);
  root.style.setProperty('--up-on-ink', colors.onInk);
  root.style.setProperty('--up-ink-accent', colors.inkAccent);
  root.style.setProperty('--up-dot', colors.dot);

  root.setAttribute('data-theme', id);

  // Liquid Glass: thêm biến đặc biệt cho hiệu ứng kính trong suốt
  if (id === 'liquid-glass') {
    root.style.setProperty('--glass-blur', '40px');
    root.style.setProperty('--glass-saturate', '1.8');
    root.style.setProperty('--glass-bg', 'rgba(255, 255, 255, 0.55)');
    root.style.setProperty('--glass-border-light', 'rgba(255, 255, 255, 0.6)');
  } else {
    root.style.removeProperty('--glass-blur');
    root.style.removeProperty('--glass-saturate');
    root.style.removeProperty('--glass-bg');
    root.style.removeProperty('--glass-border-light');
  }
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      themeId: DEFAULT_THEME,

      setTheme: (id) => {
        applyThemeCssVars(id);
        set({ themeId: id });
      },

      applyTheme: (id) => {
        applyThemeCssVars(id);
      },
    }),
    {
      name: 'unipark-theme',
      onRehydrateStorage: () => (state) => {
        // Khi restore từ localStorage, apply theme ngay
        if (state) {
          applyThemeCssVars(state.themeId);
        }
      },
    }
  )
);

export const selectThemeId = (s: ThemeStore) => s.themeId;
export const selectSetTheme = (s: ThemeStore) => s.setTheme;
