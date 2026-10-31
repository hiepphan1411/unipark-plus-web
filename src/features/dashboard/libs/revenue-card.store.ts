import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type KpiCardStyle = 'accent' | 'aurora' | 'glass' | 'titanium' | 'holo' | 'minimal';

export const KPI_CARD_STYLES: { id: KpiCardStyle; name: string }[] = [
  { id: 'accent', name: 'Màu nhấn' },
  { id: 'aurora', name: 'Cực quang' },
  { id: 'glass', name: 'Kính mờ' },
  { id: 'titanium', name: 'Titan' },
  { id: 'holo', name: 'Xà cừ' },
  { id: 'minimal', name: 'Tối giản' },
];

export interface KpiSkin {
  /** Nền của chính thẻ, lớp hoa văn nằm trong KpiCardBackground */
  surface: string;
  text: string;
  muted: string;
  /** Nhãn % và nút tròn đặt trên thẻ */
  chip: string;
}

const ON_DARK = { surface: 'bg-black shadow-card', text: 'text-white', muted: 'text-white/70', chip: 'bg-white/15 text-white' };

// Nội dung thẻ không tự chọn màu chữ: chữ trắng trên Titan nhưng chữ tối trên Xà cừ
export const KPI_SKIN: Record<KpiCardStyle, KpiSkin> = {
  accent: { surface: 'bg-brand dark:bg-brand-dark', text: 'text-on-brand', muted: 'text-on-brand/80', chip: 'bg-on-brand/20 text-on-brand' },
  aurora: ON_DARK,
  titanium: ON_DARK,
  holo: { surface: 'bg-white shadow-card', text: 'text-black/85', muted: 'text-black/55', chip: 'bg-black/[0.08] text-black/80' },
  glass: { surface: 'shadow-card', text: 'text-main', muted: 'text-main/60', chip: 'bg-main/10 text-main' },
  minimal: { surface: 'shadow-card', text: 'text-brand', muted: 'text-muted', chip: 'bg-brand-soft text-brand' },
};

interface RevenueCardState {
  style: KpiCardStyle;
  setStyle: (style: KpiCardStyle) => void;
}

// ============================================================
// Kiểu nền thẻ Doanh thu của từng người - cùng 6 kiểu thẻ tổng quan bên mobile, giữ trong trình duyệt
// ============================================================
export const useRevenueCardStore = create<RevenueCardState>()(
  persist(
    (set) => ({
      style: 'accent',
      setStyle: (style) => set({ style }),
    }),
    { name: 'unipark-revenue-card' },
  ),
);
