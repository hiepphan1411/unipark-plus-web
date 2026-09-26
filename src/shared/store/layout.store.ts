import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// floating = thanh nổi phía trên nội dung, sidebar = cột dọc bên phải
export type TabBarPosition = 'floating' | 'sidebar';

interface LayoutState {
  showTabBar: boolean;
  tabBarPosition: TabBarPosition;
  setShowTabBar: (show: boolean) => void;
  setTabBarPosition: (position: TabBarPosition) => void;
}

// ============================================================
// Tùy chọn bố cục của từng người - lưu localStorage để giữ qua các lần đăng nhập
// ============================================================
export const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      showTabBar: true,
      tabBarPosition: 'floating',
      setShowTabBar: (showTabBar) => set({ showTabBar }),
      setTabBarPosition: (tabBarPosition) => set({ tabBarPosition }),
    }),
    { name: 'unipark-layout' },
  ),
);
