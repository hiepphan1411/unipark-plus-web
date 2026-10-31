import { useState } from 'react';
import { clsx } from 'clsx';
import { ThemeSwatches } from '@features/settings/ui/AppearancePicker';
import { Icon } from '@shared/ui/layout';
import { useThemeStore } from '@shared/store/theme.store';

const BUTTON =
  'grid h-9 w-9 place-items-center rounded-full text-main transition-[background-color,transform] duration-200 ease-expo hover:bg-accent active:scale-90';

// ============================================================
// AppearanceControl - đổi sáng/tối và màu nhấn ngay ở màn đăng nhập, chưa vào được Cài đặt
// ============================================================
export function AppearanceControl() {
  const [open, setOpen] = useState(false);
  const isDark = useThemeStore((s) => s.uiStyle === 'dark');
  const setUiStyle = useThemeStore((s) => s.setUiStyle);

  return (
    <div className="absolute top-4 right-4 z-20">
      <div className="glass flex items-center gap-0.5 rounded-full p-1">
        <button
          type="button"
          id="ui-style-toggle"
          aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          onClick={() => setUiStyle(isDark ? 'liquid-glass' : 'dark')}
          className={BUTTON}
        >
          <Icon name={isDark ? 'sun' : 'moon'} size={18} />
        </button>
        <button
          type="button"
          id="theme-picker-trigger"
          aria-label="Chọn màu nhấn"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className={BUTTON}
        >
          <span
            className={clsx(
              'h-[18px] w-[18px] rounded-full bg-brand ring-2 ring-main/10',
              'transition-transform duration-200 ease-spring',
              open && 'scale-110',
            )}
          />
        </button>
      </div>

      {open && (
        <>
          <div className="fixed inset-0 -z-10" onClick={() => setOpen(false)} />
          <div className="glass-strong absolute top-full right-0 mt-2 w-[154px] animate-palette-in rounded-[22px] p-2.5">
            <ThemeSwatches compact />
          </div>
        </>
      )}
    </div>
  );
}
