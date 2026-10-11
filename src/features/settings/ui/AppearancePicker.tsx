import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import {
  APP_THEMES,
  UI_STYLES,
  iosColorsOf,
  resolvePalette,
  type IosColors,
  type ThemeId,
  type UiStyle,
} from '@shared/constants/theme.constants';
import { useThemeStore } from '@shared/store/theme.store';

// ============================================================
// Bộ chọn giao diện - cùng hình với UiStylePicker + ThemePicker bên mobile:
//  - Hai ảnh thu nhỏ Liquid Glass / Tối: nhìn là biết chọn gì, không cần chữ mô tả. Ảnh vẽ bằng
//    màu của CHÍNH chế độ đó (không theo chế độ đang bật) nên màu đặt qua `style`.
//  - Hàng chấm màu nhấn: chấm đang chọn có vòng viền cách một khe và dấu tích, tên màu bên dưới.
// ============================================================
function StylePreview({ colors, primary, onPrimary }: { colors: IosColors; primary: string; onPrimary: string }) {
  return (
    <div style={{ backgroundColor: colors.bg }} className="relative h-[124px] w-full overflow-hidden rounded-[14px] p-2.5">
      <div style={{ backgroundColor: colors.label, opacity: 0.75 }} className="h-2 w-12 rounded-full" />
      <div style={{ backgroundColor: primary }} className="mt-2 rounded-[11px] p-2">
        <div style={{ backgroundColor: onPrimary, opacity: 0.6 }} className="h-1.5 w-8 rounded-full" />
        <div style={{ backgroundColor: onPrimary }} className="mt-1.5 h-2.5 w-14 rounded-full" />
      </div>
      <div style={{ backgroundColor: colors.card }} className="mt-1.5 h-[18px] rounded-[8px]" />
      <div className="absolute right-2.5 bottom-2 left-2.5 flex gap-1.5">
        <div
          style={{ backgroundColor: colors.card, borderColor: colors.separator }}
          className="flex h-[18px] flex-1 items-center justify-around rounded-full border-[0.5px] px-2"
        >
          {[0, 1, 2, 3].map((index) => (
            <span
              key={index}
              style={{ backgroundColor: index === 0 ? primary : colors.secondary }}
              className="h-1.5 w-1.5 rounded-full"
            />
          ))}
        </div>
        <div style={{ backgroundColor: primary }} className="h-[18px] w-[18px] rounded-full" />
      </div>
    </div>
  );
}

/** Vòng tròn chọn: đã chọn = tròn màu nhấn có dấu tích, chưa chọn = viền mảnh */
function RadioDot({ active }: { active: boolean }) {
  return active ? (
    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
      <Icon name="check" size={12} strokeWidth={3} />
    </span>
  ) : (
    <span className="h-5 w-5 shrink-0 rounded-full border-[1.5px] border-faint" />
  );
}

export function UiStylePicker() {
  const themeId = useThemeStore((s) => s.themeId);
  const uiStyle = useThemeStore((s) => s.uiStyle);
  const setUiStyle = useThemeStore((s) => s.setUiStyle);

  return (
    <div role="radiogroup" aria-label="Phong cách giao diện" className="grid grid-cols-2 gap-3">
      {UI_STYLES.map((option) => {
        const active = option.id === uiStyle;
        const preview = resolvePalette(themeId, option.id);
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setUiStyle(option.id)}
            className={clsx(
              'rounded-[22px] border-2 bg-main/[0.035] p-2.5 text-left transition-[border-color,transform] duration-200 ease-expo active:scale-[.97]',
              active ? 'border-brand' : 'border-transparent hover:border-subtle',
            )}
          >
            <StylePreview colors={iosColorsOf(option.id)} primary={preview.primary} onPrimary={preview.onPrimary} />
            <span className="mt-2.5 flex items-center gap-1.5 px-0.5 pb-0.5">
              <span className="flex-1 text-[15px] font-semibold tracking-[-.015em] text-main">{option.name}</span>
              <RadioDot active={active} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

const SWATCH = 34;

export function ThemeSwatches({ compact = false }: { compact?: boolean }) {
  const themeId = useThemeStore((s) => s.themeId);
  const uiStyle = useThemeStore((s) => s.uiStyle);
  const setTheme = useThemeStore((s) => s.setTheme);
  const current = APP_THEMES.find((theme) => theme.id === themeId) ?? APP_THEMES[0];

  return (
    <div>
      <div role="radiogroup" aria-label="Màu nhấn" className={clsx('flex flex-wrap', compact ? 'gap-1' : 'gap-x-2 gap-y-3')}>
        {APP_THEMES.map((theme) => {
          // Chấm hiện đúng màu nhấn sẽ dùng ở chế độ đang bật (bản tối sáng hơn bản sáng)
          const palette = resolvePalette(theme.id as ThemeId, uiStyle as UiStyle);
          const active = theme.id === themeId;
          return (
            <button
              key={theme.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={theme.name}
              title={theme.name}
              onClick={() => setTheme(theme.id)}
              style={{ width: SWATCH + 8, height: SWATCH + 8, borderColor: active ? palette.primary : 'transparent' }}
              className="grid shrink-0 place-items-center rounded-full border-2 transition-transform duration-200 ease-spring hover:scale-110 active:scale-90"
            >
              <span
                style={{ width: SWATCH, height: SWATCH, backgroundColor: palette.primary, color: palette.onPrimary }}
                className="grid place-items-center rounded-full"
              >
                {active && <Icon name="check" size={16} strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>
      {!compact && (
        <p className="mt-3 text-[13px] text-muted">
          <span className="font-semibold text-main">{current.name}</span>, {current.desc.toLowerCase()}
        </p>
      )}
    </div>
  );
}

/** Khối "Giao diện" đầy đủ: phong cách sáng/tối + màu nhấn */
export function AppearancePicker() {
  return (
    <div className="flex flex-col gap-6">
      <UiStylePicker />
      <div>
        <p className="mb-3 px-1 text-[13px] font-medium text-muted">Màu nhấn</p>
        <ThemeSwatches />
      </div>
    </div>
  );
}
