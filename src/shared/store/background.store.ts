import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BackgroundKind } from '../constants/background.constants';
import { BACKGROUND_SWATCHES } from '../constants/background.constants';

interface BackgroundState {
  kind: BackgroundKind;
  color: string;
  /** Ảnh đã nén dạng data URL - không có backend lưu file nên giữ ngay trong trình duyệt */
  image: string | null;
  /** Độ phủ lớp màu nền lên ảnh (0-80%) để chữ trên ảnh vẫn đọc được */
  dim: number;
  setKind: (kind: BackgroundKind) => void;
  setColor: (color: string) => void;
  setImage: (image: string | null) => void;
  setDim: (dim: number) => void;
  reset: () => void;
}

const DEFAULTS = { kind: 'default' as BackgroundKind, color: BACKGROUND_SWATCHES[0].value, image: null, dim: 25 };

// ============================================================
// Nền hệ thống của từng người - AppShell đọc store này để vẽ nền phía sau nội dung
// ============================================================
export const useBackgroundStore = create<BackgroundState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setKind: (kind) => set({ kind }),
      setColor: (color) => set({ color, kind: 'color' }),
      setImage: (image) => set(image ? { image, kind: 'image' } : { image: null, kind: 'default' }),
      setDim: (dim) => set({ dim }),
      reset: () => set(DEFAULTS),
    }),
    { name: 'unipark-background' },
  ),
);
