import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// floating = thanh nổi phía trên nội dung, sidebar = cột dọc (phía đối diện menu điều hướng)
export type TabBarPosition = 'floating' | 'sidebar';
// left/right = menu cây thư mục dạng sidebar, dock = thanh nổi dạng pill dưới đáy
export type NavPosition = 'left' | 'right' | 'dock';

interface LayoutState {
  showTabBar: boolean;
  tabBarPosition: TabBarPosition;
  navPosition: NavPosition;
  /** Nhóm menu đang thu gọn trên sidebar */
  collapsedGroups: string[];
  setShowTabBar: (show: boolean) => void;
  setTabBarPosition: (position: TabBarPosition) => void;
  setNavPosition: (position: NavPosition) => void;
  toggleGroup: (groupId: string) => void;
}

// ============================================================
// Tùy chọn bố cục của từng người - lưu localStorage để giữ qua các lần đăng nhập
// ============================================================
export const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      showTabBar: true,
      tabBarPosition: 'floating',
      navPosition: 'left',
      collapsedGroups: [],
      setShowTabBar: (showTabBar) => set({ showTabBar }),
      setTabBarPosition: (tabBarPosition) => set({ tabBarPosition }),
      setNavPosition: (navPosition) => set({ navPosition }),
      toggleGroup: (groupId) =>
        set((s) => ({
          collapsedGroups: s.collapsedGroups.includes(groupId)
            ? s.collapsedGroups.filter((id) => id !== groupId)
            : [...s.collapsedGroups, groupId],
        })),
    }),
    { name: 'unipark-layout' },
  ),
);
