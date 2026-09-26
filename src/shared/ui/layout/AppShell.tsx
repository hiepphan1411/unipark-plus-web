import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { CommandPalette } from "./CommandPalette";
import type { PaletteAction } from "./CommandPalette";
import { NavMenu, NAV_SIDEBAR_WIDTH } from "./NavMenu";
import type { NavMenuMode } from "./NavMenu";
import { TabBar } from "./TabBar";
import type { TabBarItem } from "./TabBar";
import type { ShellScreen } from "./shell.types";
import { TabSidebar, TAB_SIDEBAR_WIDTH } from "./TabSidebar";
import { useTabsStore } from "@shared/store/tabs.store";
import { useLayoutStore } from "@shared/store/layout.store";

interface AppShellProps {
  screens: ShellScreen[];
  userInitials?: string;
}

const SIDEBAR_MIN_WIDTH = 1024;

export function AppShell({ screens }: AppShellProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [mode, setMode] = useState<NavMenuMode>("sidebar");
  const [isWide, setIsWide] = useState(true);
  const showTabBar = useLayoutStore((s) => s.showTabBar);
  const tabBarPosition = useLayoutStore((s) => s.tabBarPosition);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pageKey, setPageKey] = useState(0);
  const [slideDir, setSlideDir] = useState<"left" | "right">("right");
  const prevIndexRef = useRef(-1);

  const tabs = useTabsStore((s) => s.tabs);
  const seeded = useTabsStore((s) => s.seeded);
  const seedTabs = useTabsStore((s) => s.seedTabs);
  const openTab = useTabsStore((s) => s.openTab);
  const closeTab = useTabsStore((s) => s.closeTab);
  const closeOtherTabs = useTabsStore((s) => s.closeOtherTabs);
  const closeTabsToRight = useTabsStore((s) => s.closeTabsToRight);
  const closeAllTabs = useTabsStore((s) => s.closeAllTabs);
  const toggleTabPin = useTabsStore((s) => s.toggleTabPin);
  const reorderTabs = useTabsStore((s) => s.reorderTabs);

  const current = useMemo(
    () => screens.find((s) => s.path === pathname) ?? screens[0],
    [screens, pathname],
  );

  const tabItems = useMemo<TabBarItem[]>(
    () =>
      tabs.flatMap((tab) => {
        const screen = screens.find((s) => s.id === tab.id);
        if (!screen) return [];
        return [
          {
            id: screen.id,
            label: screen.label,
            icon: screen.icon,
            badge: screen.badge,
            pinned: tab.pinned,
          },
        ];
      }),
    [tabs, screens],
  );

  const dockItems = useMemo(
    () =>
      screens
        .filter((s) => s.inDock)
        .map((s) => ({ id: s.id, label: s.label, icon: s.dockIcon ?? s.icon })),
    [screens],
  );

  const paletteActions = useMemo<PaletteAction[]>(
    () =>
      screens.map((s) => ({
        label: `Đi tới ${s.label}`,
        icon: s.icon,
        hint: "Màn hình",
        target: s.id,
      })),
    [screens],
  );

  const go = useCallback(
    (id: string) => {
      const target = screens.find((s) => s.id === id);
      if (!target || target.path === pathname) return;

      const curIdx = tabs.findIndex((t) => t.id === current.id);
      const nextIdx = tabs.findIndex((t) => t.id === id);
      if (curIdx >= 0 && nextIdx >= 0) {
        setSlideDir(nextIdx < curIdx ? "left" : "right");
      }

      navigate(target.path);
    },
    [screens, pathname, navigate, tabs, current.id],
  );

  useEffect(() => {
    if (seeded) return;
    seedTabs(screens.filter((s) => s.inPill).map((s) => s.id));
  }, [seeded, screens, seedTabs]);

  useEffect(() => {
    openTab(current.id);
  }, [current.id, openTab]);

  const handleCloseTab = useCallback(
    (id: string) => {
      const at = tabs.findIndex((t) => t.id === id);
      closeTab(id);
      if (id !== current.id) return;
      const next = tabs[at + 1] ?? tabs[at - 1];
      if (next) go(next.id);
    },
    [tabs, current.id, closeTab, go],
  );

  const handleCloseOthers = useCallback(
    (id: string) => {
      closeOtherTabs(id);
      go(id);
    },
    [closeOtherTabs, go],
  );

  const handleCloseRight = useCallback(
    (id: string) => {
      const from = tabs.findIndex((t) => t.id === id);
      const at = tabs.findIndex((t) => t.id === current.id);
      closeTabsToRight(id);
      if (from >= 0 && at > from && !tabs[at]?.pinned) go(id);
    },
    [tabs, current.id, closeTabsToRight, go],
  );

  const handleRestoreTabs = useCallback(() => {
    openTab(current.id);
  }, [current.id, openTab]);

  useEffect(() => {
    const curIdx = tabs.findIndex((t) => t.id === current.id);
    if (
      prevIndexRef.current >= 0 &&
      curIdx >= 0 &&
      prevIndexRef.current !== curIdx
    ) {
      setSlideDir(curIdx < prevIndexRef.current ? "left" : "right");
    }
    prevIndexRef.current = curIdx;
    setPageKey((k) => k + 1);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onResize = () => {
      const wide = window.innerWidth >= SIDEBAR_MIN_WIDTH;
      setIsWide(wide);
      if (!wide) setMode("dock");
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Màn hẹp không đủ chỗ cho cột tab bên phải - tự quay về thanh nổi
  const tabLayout = !showTabBar ? "hidden" : tabBarPosition === "sidebar" && isWide ? "sidebar" : "floating";
  const tabProps = {
    items: tabItems,
    value: current.id,
    onSelect: go,
    onClose: handleCloseTab,
    onCloseOthers: handleCloseOthers,
    onCloseRight: handleCloseRight,
    onCloseAll: closeAllTabs,
    onTogglePin: toggleTabPin,
    onNewTab: () => setPaletteOpen(true),
    onReorder: reorderTabs,
  };

  return (
    <div
      style={{
        paddingLeft: mode === "sidebar" ? NAV_SIDEBAR_WIDTH : 0,
        paddingRight: tabLayout === "sidebar" ? TAB_SIDEBAR_WIDTH : 0,
      }}
      className="min-h-screen bg-page pb-[200px] font-sans text-main
                 transition-[padding-left,padding-right] duration-500 ease-expo
                 [background-image:radial-gradient(var(--up-dot)_1px,transparent_1px)]
                 [background-position:-13px_-13px] [background-size:26px_26px]"
    >
      {tabLayout === "floating" ? (
        <div
          className="sticky top-0 z-20 px-5 pt-5 pb-2
                     bg-page/80 backdrop-blur-lg
                     [background-image:radial-gradient(var(--up-dot)_1px,transparent_1px)]
                     [background-position:-13px_-13px] [background-size:26px_26px]"
        >
          <TabBar {...tabProps} onRestore={handleRestoreTabs} />
        </div>
      ) : (
        // Không có thanh nổi thì chừa khoảng đầu trang để tiêu đề không dính mép
        <div className="h-7" />
      )}

      <main className="mx-auto px-5 overflow-x-hidden">
        <header className="mb-[26px] flex flex-wrap items-end justify-between gap-6">
          <div className="w-full">
            <h1 className="mb-1.5 text-[34px] leading-[1.1] font-extrabold tracking-[-.03em] text-main">
              {current.title}
            </h1>
            <p className="text-[15px] leading-relaxed text-pretty text-muted">
              {current.subtitle}
            </p>
          </div>
          {current.actions && (
            <div className="flex gap-2">{current.actions}</div>
          )}
        </header>

        <div
          key={pageKey}
          className={
            slideDir === "left"
              ? "animate-page-in-left"
              : "animate-page-in-right"
          }
        >
          <Outlet />
        </div>
      </main>

      <NavMenu
        items={dockItems}
        active={current.id}
        mode={mode}
        onModeChange={setMode}
        onSelect={go}
      />

      {tabLayout === "sidebar" && <TabSidebar {...tabProps} />}

      <CommandPalette
        open={paletteOpen}
        actions={paletteActions}
        onClose={() => setPaletteOpen(false)}
        onRun={(action) => go(action.target)}
      />
    </div>
  );
}
