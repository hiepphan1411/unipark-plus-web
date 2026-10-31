import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BackgroundKind } from '../constants/background.constants';
import {
  BACKGROUND_SWATCHES,
  DEFAULT_BACKGROUND_DIM,
  DEFAULT_BACKGROUND_IMAGE,
} from '../constants/background.constants';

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

export const BACKGROUND_DEFAULTS = {
  kind: 'image' as BackgroundKind,
  color: BACKGROUND_SWATCHES[0].value,
  image: DEFAULT_BACKGROUND_IMAGE as string | null,
  dim: DEFAULT_BACKGROUND_DIM,
};

// ============================================================
// Nền hệ thống của từng người - AppShell đọc store này để vẽ nền phía sau nội dung
// ============================================================
export const useBackgroundStore = create<BackgroundState>()(
  persist(
    (set) => ({
      ...BACKGROUND_DEFAULTS,
      setKind: (kind) => set({ kind }),
      setColor: (color) => set({ color, kind: 'color' }),
      setImage: (image) => set(image ? { image, kind: 'image' } : { image: null, kind: 'default' }),
      setDim: (dim) => set({ dim }),
      reset: () => set(BACKGROUND_DEFAULTS),
    }),
    {
      name: 'unipark-background',
      version: 1,
      // Bản cũ mặc định là nền trơn nên kind 'default' chưa chắc là do người dùng chọn: đưa sang
      // nền mặc định mới. Ai đã chọn màu hoặc ảnh riêng thì giữ nguyên
      migrate: (persisted, version) => {
        const state = persisted as Partial<BackgroundState>;
        return (version < 1 && state.kind === 'default' ? { ...state, ...BACKGROUND_DEFAULTS } : state) as BackgroundState;
      },
    },
  ),
);
