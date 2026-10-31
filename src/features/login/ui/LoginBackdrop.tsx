import { useEffect } from 'react';
import { DEFAULT_BACKGROUND_IMAGE } from '@shared/constants/background.constants';
import { useBackgroundStore } from '@shared/store/background.store';

// ============================================================
// LoginBackdrop - ảnh nền làm mờ phía sau thẻ đăng nhập. Dùng lại ảnh + lớp phủ của AppShell và
// bật cùng lớp kính html[data-bg="glass"], để sau khi đăng nhập giao diện không bị đổi đột ngột.
// ============================================================
export function LoginBackdrop() {
  const image = useBackgroundStore((s) => (s.kind === 'image' ? s.image : null));
  const dim = useBackgroundStore((s) => s.dim);
  // Người dùng chọn nền trơn trong Cài đặt thì màn đăng nhập vẫn cần ảnh để thẻ kính có nền
  const src = image ?? DEFAULT_BACKGROUND_IMAGE;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.bg = 'glass';
    return () => {
      delete root.dataset.bg;
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* scale để viền mờ của ảnh nằm ngoài khung nhìn */}
      <img
        key={src}
        src={src}
        alt=""
        className="absolute inset-0 h-full w-full scale-105 animate-fade-in object-cover blur-sm"
      />
      <div className="absolute inset-0 bg-page" style={{ opacity: dim / 100 }} />
    </div>
  );
}
