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

/** Áp dụng CSS variables lên :root */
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
  root.setAttribute('data-theme', id);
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
