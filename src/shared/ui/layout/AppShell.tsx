import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { CommandPalette } from "./CommandPalette";
import type { PaletteAction } from "./CommandPalette";
import { NavMenu, NAV_SIDEBAR_WIDTH } from "./NavMenu";
import type { NavMenuMode, NavSide } from "./NavMenu";
import { TabBar } from "./TabBar";
import type { TabBarItem } from "./TabBar";
import type { NavGroup, ShellScreen } from "./shell.types";
import { TabSidebar, TAB_SIDEBAR_WIDTH } from "./TabSidebar";
import { useTabsStore } from "@shared/store/tabs.store";
import { useLayoutStore } from "@shared/store/layout.store";
import { useBackgroundStore } from "@shared/store/background.store";
import { useFocusModeStore } from "@shared/hooks/use-focus-mode";
import { useThemeStore } from "@shared/store/theme.store";
import { clsx } from "clsx";

interface AppShellProps {
  screens: ShellScreen[];
  /** Thư mục của menu điều hướng, theo thứ tự hiển thị */
  groups?: NavGroup[];
  userInitials?: string;
}

const SIDEBAR_MIN_WIDTH = 1024;

export function AppShell({ screens, groups = [] }: AppShellProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [isWide, setIsWide] = useState(true);
  const showTabBar = useLayoutStore((s) => s.showTabBar);
  const tabBarPosition = useLayoutStore((s) => s.tabBarPosition);
  const navPosition = useLayoutStore((s) => s.navPosition);
  const setNavPosition = useLayoutStore((s) => s.setNavPosition);
  const collapsedGroups = useLayoutStore((s) => s.collapsedGroups);
  const toggleGroup = useLayoutStore((s) => s.toggleGroup);
  // Nhớ phía sidebar gần nhất để nút "mở menu" trên dock mở lại đúng phía
  const lastSideRef = useRef<NavSide>(
    navPosition === "right" ? "right" : "left",
  );
  if (navPosition !== "dock") lastSideRef.current = navPosition;
  const navSide = lastSideRef.current;
  // Màn hẹp không đủ chỗ cho sidebar - ép dock nhưng không ghi đè lựa chọn đã lưu
  const mode: NavMenuMode =
    isWide && navPosition !== "dock" ? "sidebar" : "dock";
  const setMode = useCallback(
    (next: NavMenuMode) =>
      setNavPosition(next === "dock" ? "dock" : lastSideRef.current),
    [setNavPosition],
  );
  const bgKind = useBackgroundStore((s) => s.kind);
  const bgColor = useBackgroundStore((s) => s.color);
  const bgImage = useBackgroundStore((s) => s.image);
  const bgDim = useBackgroundStore((s) => s.dim);
  const isDark = useThemeStore((s) => s.uiStyle === "dark");
  // Màn giám sát phóng to: ẩn khung, nội dung chiếm trọn cửa sổ. Vẫn render <Outlet /> tại chỗ để
  // màn hình không mount lại (mất ô đang nhập, ngắt kết nối realtime)
  const focusMode = useFocusModeStore((s) => s.active);
  // Chọn "hình ảnh" nhưng chưa tải ảnh nào thì vẫn giữ nền mặc định
  const background = bgKind === "image" && !bgImage ? "default" : bgKind;
  // Nền ảnh → bật lớp kính cho toàn bộ bề mặt (CSS ở index.css, html[data-bg="glass"]).
  // Gắn lên <html> để cả portal (Modal, Select, ⌘K) cũng ăn theo; gỡ khi rời shell (đăng xuất)
  useEffect(() => {
    const root = document.documentElement;
    if (background === "image") root.dataset.bg = "glass";
    else delete root.dataset.bg;
    return () => {
      delete root.dataset.bg;
    };
  }, [background]);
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
        .map((s) => ({
          id: s.id,
          label: s.label,
          icon: s.dockIcon ?? s.icon,
          group: s.group,
        })),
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
      setIsWide(window.innerWidth >= SIDEBAR_MIN_WIDTH);
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Màn hẹp không đủ chỗ cho cột tab bên phải - tự quay về thanh nổi
  const tabLayout = !showTabBar
    ? "hidden"
    : tabBarPosition === "sidebar" && isWide
      ? "sidebar"
      : "floating";
  // Cột tab đứng phía đối diện menu để 2 cột không chồng nhau
  const tabSide: NavSide =
    mode === "sidebar" && navSide === "right" ? "left" : "right";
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
        // Màu do người dùng tự chọn - giá trị động nên đưa qua biến CSS
        // Bảng màu nền là tông nhạt; ở chế độ tối chỉ giữ sắc độ, pha vào nền đen để chữ trắng vẫn đọc được
        ["--up-shell-bg" as string]:
          background === "color"
            ? isDark
              ? `color-mix(in srgb, ${bgColor} 14%, #000)`
              : bgColor
            : undefined,
        paddingLeft: focusMode
          ? 0
          : (mode === "sidebar" && navSide === "left" ? NAV_SIDEBAR_WIDTH : 0) +
            (tabLayout === "sidebar" && tabSide === "left"
              ? TAB_SIDEBAR_WIDTH
              : 0),
        paddingRight: focusMode
          ? 0
          : (mode === "sidebar" && navSide === "right" ? NAV_SIDEBAR_WIDTH : 0) +
            (tabLayout === "sidebar" && tabSide === "right"
              ? TAB_SIDEBAR_WIDTH
              : 0),
      }}
      className={clsx(
        // isolate: lớp ảnh nền -z-10 nằm trên nền của chính shell nhưng dưới toàn bộ nội dung
        "isolate font-sans text-main",
        focusMode ? "h-dvh overflow-hidden" : "min-h-screen pb-[200px]",
        "transition-[padding-left,padding-right,background-color] duration-500 ease-expo",
        // Nền mặc định là nền nhóm của iOS (xám nhạt / đen) - thẻ trắng nổi lên trên như app mobile
        background === "default" && "bg-page",
        background === "color" && "bg-(--up-shell-bg)",
        background === "image" && "bg-page",
      )}
    >
      {background === "image" && bgImage && (
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${bgImage}")` }}
          />
          <div
            className="absolute inset-0 bg-page"
            style={{ opacity: bgDim / 100 }}
          />
        </div>
      )}
      {!focusMode &&
        (tabLayout === "floating" ? (
          <div
            className="sticky top-0 z-20 px-5 pt-5 pb-2"
          >
            <TabBar {...tabProps} onRestore={handleRestoreTabs} />
          </div>
        ) : (
          // Không có thanh nổi thì chừa khoảng đầu trang để tiêu đề không dính mép
          <div className="h-7" />
        ))}

      <main className={focusMode ? "h-full" : "mx-auto px-5 overflow-x-hidden"}>
        {/* Tiêu đề lớn kiểu iOS (Large Title 34pt đậm) + dòng mô tả màu phụ */}
        {!focusMode && (
          <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-1 pt-2">
            <div className="w-full">
              <h1 className="text-[34px] leading-[1.12] font-bold tracking-[-.032em] text-balance text-main">
                {current.title}
              </h1>
              <p className="mt-1.5 max-w-[860px] text-[15px] leading-relaxed text-pretty text-muted">
                {current.subtitle}
              </p>
            </div>
            {current.actions && (
              <div className="flex flex-wrap items-center gap-2.5">{current.actions}</div>
            )}
          </header>
        )}

        <div
          key={pageKey}
          className={clsx(
            slideDir === "left"
              ? "animate-page-in-left"
              : "animate-page-in-right",
            focusMode && "h-full",
          )}
        >
          <Outlet />
        </div>
      </main>

      {!focusMode && (
        <NavMenu
          items={dockItems}
          groups={groups}
          active={current.id}
          mode={mode}
          side={navSide}
          collapsedGroups={collapsedGroups}
          onToggleGroup={toggleGroup}
          onModeChange={setMode}
          onSelect={go}
        />
      )}

      {!focusMode && tabLayout === "sidebar" && <TabSidebar {...tabProps} side={tabSide} />}

      <CommandPalette
        open={paletteOpen}
        actions={paletteActions}
        onClose={() => setPaletteOpen(false)}
        onRun={(action) => go(action.target)}
      />
    </div>
  );
}
