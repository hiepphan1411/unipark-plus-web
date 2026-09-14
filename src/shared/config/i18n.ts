import vi from './locales/vi.json';
import en from './locales/en.json';
import { useLanguageStore } from '../store/language.store';
import type { Language } from '../store/language.store';

// ============================================================
// i18n — hệ thống đa ngôn ngữ web, cấu trúc giống mobile
//
// Dùng: const { t } = useTranslation();
//       t('guard.dashboard.vehiclesParked')
//       t('common.showing', { from: 1, to: 10, total: 50 })
// ============================================================
type Messages = typeof vi;

const MESSAGES: Record<Language, Messages> = { vi, en };

/** Truy xuất giá trị lồng nhau bằng dot-notation key */
function getNestedValue(obj: unknown, path: string): string {
  const keys = path.split('.');
  let current: unknown = obj;
  for (const key of keys) {
    if (current == null || typeof current !== 'object') return path;
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === 'string' ? current : path;
}

/** Thay thế {{param}} bằng giá trị thật */
function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{{${key}}}`,
  );
}

/** Hàm dịch thuần — không cần hook, dùng cho utility */
export function translate(
  key: string,
  params?: Record<string, string | number>,
  lang?: Language,
): string {
  const language = lang ?? useLanguageStore.getState().language;
  const raw = getNestedValue(MESSAGES[language], key);
  return interpolate(raw, params);
}

/** Hook dùng trong component React */
export function useTranslation() {
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  const t = (key: string, params?: Record<string, string | number>): string => {
    const raw = getNestedValue(MESSAGES[language], key);
    return interpolate(raw, params);
  };

  return { t, language, setLanguage };
}

/** Định dạng tiền VND */
export function formatCurrency(amount: number, lang?: Language): string {
  const language = lang ?? useLanguageStore.getState().language;
  if (language === 'vi') {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  }
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'VND' }).format(amount);
}

/** Định dạng ngày */
export function formatDate(date: string | Date, lang?: Language): string {
  const language = lang ?? useLanguageStore.getState().language;
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/** Định dạng ngày giờ */
export function formatDateTime(date: string | Date, lang?: Language): string {
  const language = lang ?? useLanguageStore.getState().language;
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
