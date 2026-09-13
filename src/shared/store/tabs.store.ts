import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface OpenTab {
  id: string;
  pinned: boolean;
}

interface TabsState {
  tabs: OpenTab[];
  seeded: boolean;
}

interface TabsActions {
  seedTabs: (ids: string[]) => void;
  openTab: (id: string) => void;
  closeTab: (id: string) => void;
  closeOtherTabs: (id: string) => void;
  closeTabsToRight: (id: string) => void;
  closeAllTabs: () => void;
  toggleTabPin: (id: string) => void;
  reorderTabs: (fromIndex: number, toIndex: number) => void;
}

type TabsStore = TabsState & TabsActions;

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

      reorderTabs: (fromIndex, toIndex) =>
        set((s) => {
          if (fromIndex === toIndex) return s;
          const next = [...s.tabs];
          const [moved] = next.splice(fromIndex, 1);
          next.splice(toIndex, 0, moved);
          return { tabs: next };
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
