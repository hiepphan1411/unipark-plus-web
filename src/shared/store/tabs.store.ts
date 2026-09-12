import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

// ============================================================
// Tabs Store - danh sách tab đang mở của AppShell (kiểu trình duyệt)
//
// Tab chỉ giữ `id` của màn trong SCREENS, nhãn/icon vẫn đọc từ navigation.tsx
// nên đổi tên hay đổi icon màn không cần dọn storage.
//
// Thứ tự phần tử trong mảng = thứ tự hiển thị trên thanh tab, tab ghim luôn bị
// dồn lên đầu mảng - nhờ vậy "đóng các tab bên phải" chỉ là một phép cắt mảng.
//
// Lưu vào sessionStorage chứ không localStorage: đóng cửa sổ trình duyệt là mất
// phiên làm việc, mở lại thì về bộ tab mặc định - giống trình duyệt thật.
// ============================================================
export interface OpenTab {
  /** id màn hình trong SCREENS */
  id: string;
  pinned: boolean;
}

interface TabsState {
  tabs: OpenTab[];
  /** Đã gieo bộ tab mặc định lần đầu chưa - tránh mở lại đúng tab người dùng vừa đóng */
  seeded: boolean;
}

interface TabsActions {
  /** Gieo bộ tab mặc định cho phiên mới, chỉ chạy đúng một lần */
  seedTabs: (ids: string[]) => void;
  /** Mở tab cho màn `id`, đã mở rồi thì giữ nguyên vị trí cũ */
  openTab: (id: string) => void;
  closeTab: (id: string) => void;
  /** Đóng mọi tab khác, giữ lại tab ghim (giống trình duyệt) */
  closeOtherTabs: (id: string) => void;
  /** Đóng các tab nằm sau `id`, giữ lại tab ghim */
  closeTabsToRight: (id: string) => void;
  /** Đóng sạch, kể cả tab ghim - thanh tab thu về một chấm */
  closeAllTabs: () => void;
  toggleTabPin: (id: string) => void;
}

type TabsStore = TabsState & TabsActions;

/**
 * Vị trí chèn của một tab vừa đổi trạng thái ghim: ngay sau nhóm ghim.
 * Ghim -> tab rơi xuống cuối nhóm ghim; bỏ ghim -> tab lên đầu nhóm chưa ghim.
 */
function pinBoundary(tabs: OpenTab[]): number {
  return tabs.filter((t) => t.pinned).length;
}

export const useTabsStore = create<TabsStore>()(
  persist(
    (set) => ({
      tabs: [],
      seeded: false,

      seedTabs: (ids) =>
        set((s) => {
          if (s.seeded) return s;
          // Giữ lại tab đã mở trước đó (deep-link chạy trước lần gieo đầu tiên)
          const extra = s.tabs.filter((t) => !ids.includes(t.id));
          return {
            tabs: [...ids.map((id) => ({ id, pinned: false })), ...extra],
            seeded: true,
          };
        }),

      openTab: (id) =>
        set((s) =>
          s.tabs.some((t) => t.id === id) ? s : { tabs: [...s.tabs, { id, pinned: false }] },
        ),

      closeTab: (id) => set((s) => ({ tabs: s.tabs.filter((t) => t.id !== id) })),

      closeOtherTabs: (id) =>
        set((s) => ({ tabs: s.tabs.filter((t) => t.id === id || t.pinned) })),

      closeTabsToRight: (id) =>
        set((s) => {
          const from = s.tabs.findIndex((t) => t.id === id);
          if (from < 0) return s;
          return { tabs: s.tabs.filter((t, i) => i <= from || t.pinned) };
        }),

      closeAllTabs: () => set({ tabs: [] }),

      toggleTabPin: (id) =>
        set((s) => {
          const tab = s.tabs.find((t) => t.id === id);
          if (!tab) return s;
          const rest = s.tabs.filter((t) => t.id !== id);
          const at = pinBoundary(rest);
          return {
            tabs: [...rest.slice(0, at), { ...tab, pinned: !tab.pinned }, ...rest.slice(at)],
          };
        }),
    }),
    {
      name: 'unipark-tabs',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ tabs: s.tabs, seeded: s.seeded }),
    },
  ),
);

export const selectTabs = (s: TabsStore) => s.tabs;
