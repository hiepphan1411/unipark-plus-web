import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ============================================================
// Language Store - quản lý ngôn ngữ hiện tại (vi | en)
// ============================================================
export type Language = 'vi' | 'en';

interface LanguageState {
  language: Language;
  setLanguage: (lang: Language) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: 'vi',
      setLanguage: (language) => set({ language }),
    }),
    { name: 'unipark-language' },
  ),
);
