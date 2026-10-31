import { useCallback, useEffect } from 'react';
import { create } from 'zustand';

interface FocusModeState {
  active: boolean;
  setActive: (active: boolean) => void;
}

/** AppShell đọc store này để ẩn tiêu đề, menu, thanh tab khi màn giám sát phóng to */
export const useFocusModeStore = create<FocusModeState>((set) => ({
  active: false,
  setActive: (active) => set({ active }),
}));

// ============================================================
// useFocusMode - phóng to màn giám sát ra toàn màn hình. Bật fullscreen trên <html> chứ không trên
// khung màn hình: phần tử fullscreen che mọi thứ ngoài nó, popup vẽ qua portal ở <body> sẽ bị khuất.
// Trình duyệt từ chối fullscreen thì vẫn có bố cục phóng to trong cửa sổ hiện tại.
// ============================================================
export function useFocusMode() {
  const active = useFocusModeStore((s) => s.active);
  const setActive = useFocusModeStore((s) => s.setActive);

  const enter = useCallback(() => {
    setActive(true);
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
  }, [setActive]);

  const exit = useCallback(() => {
    setActive(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, [setActive]);

  useEffect(() => {
    // Esc hoặc F11 của trình duyệt thoát fullscreen - bố cục phải thoát theo
    const onChange = () => {
      if (!document.fullscreenElement) setActive(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [setActive]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      // Esc đang dành cho popup thì để popup đóng trước
      if (e.key === 'Escape' && !document.querySelector('[role="dialog"],[role="alertdialog"]')) exit();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, exit]);

  // Rời màn giám sát khi đang phóng to: AppShell phải hiện lại khung
  useEffect(() => exit, [exit]);

  return { active, enter, exit };
}
