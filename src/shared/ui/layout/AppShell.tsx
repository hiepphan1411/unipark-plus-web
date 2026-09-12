import { useCallback, useEffect, useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { clsx } from "clsx";
// import { CommandBar } from "./CommandBar";
import { CommandPalette } from "./CommandPalette";
import type { PaletteAction } from "./CommandPalette";
import { NavMenu, NAV_SIDEBAR_WIDTH } from "./NavMenu";
import type { NavMenuMode } from "./NavMenu";
import { TabBar } from "./TabBar";
import type { TabBarItem } from "./TabBar";
import type { ShellScreen } from "./shell.types";
import { useTabsStore } from "@shared/store/tabs.store";

// ============================================================
// AppShell - khung hệ thống của web quản trị.
//
//   CommandBar (sticky)  → thanh ink + chip màn đang mở + nút ⌘K
//   TabBar               → tab đang mở kiểu trình duyệt, thu về một chấm khi
//                          đóng hết tab
//   <Outlet />           → nội dung màn, fade + translateY mỗi lần đổi route
//   NavMenu              → dock nổi dưới đáy, bấm < đổi thành sidebar trái
//   CommandPalette       → overlay ⌘K
//
// Shell KHÔNG giữ state trang: màn đang mở suy ra từ useLocation(), mọi điều
// hướng đi qua react-router nên deep-link và nút back của trình duyệt vẫn đúng.
// Danh sách tab nằm ở tabs.store (sessionStorage) - đó là state của thanh tab,
// không phải state "màn đang mở".
// ============================================================
interface AppShellProps {
  screens: ShellScreen[];
  /** Chữ viết tắt trên avatar của command bar */
  userInitials?: string;
}

/** Dưới ngưỡng này sidebar chiếm hết màn hình nên luôn ép về dock */
const SIDEBAR_MIN_WIDTH = 1024;

export function AppShell({ screens }: AppShellProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [mode, setMode] = useState<NavMenuMode>("sidebar");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);

  const tabs = useTabsStore((s) => s.tabs);
  const seeded = useTabsStore((s) => s.seeded);
  const seedTabs = useTabsStore((s) => s.seedTabs);
  const openTab = useTabsStore((s) => s.openTab);
  const closeTab = useTabsStore((s) => s.closeTab);
  const closeOtherTabs = useTabsStore((s) => s.closeOtherTabs);
  const closeTabsToRight = useTabsStore((s) => s.closeTabsToRight);
  const closeAllTabs = useTabsStore((s) => s.closeAllTabs);
  const toggleTabPin = useTabsStore((s) => s.toggleTabPin);

  const current = useMemo(
    () => screens.find((s) => s.path === pathname) ?? screens[0],
    [screens, pathname],
  );

  // Tab chỉ lưu id -> nhãn/icon luôn đọc lại từ SCREENS, id lạ (màn đã gỡ) bị bỏ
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
      navigate(target.path);
    },
    [screens, pathname, navigate],
  );

  // Phiên mới: mở sẵn các màn đánh dấu inPill cho giống bộ nav quen thuộc
  useEffect(() => {
    if (seeded) return;
    seedTabs(screens.filter((s) => s.inPill).map((s) => s.id));
  }, [seeded, screens, seedTabs]);

  // Mọi đường vào màn (tab, dock, ⌘K, deep-link) đều tự mở tab tương ứng
  useEffect(() => {
    openTab(current.id);
  }, [current.id, openTab]);

  // Đóng tab đang xem → nhảy sang tab kề phải, hết thì kề trái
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
      // Màn đang xem vừa bị đóng theo → lùi về tab vừa bấm chuột phải
      if (from >= 0 && at > from && !tabs[at]?.pinned) go(id);
    },
    [tabs, current.id, closeTabsToRight, go],
  );

  // Đóng hết tab thì giữ nguyên màn đang xem, thanh tab thu về một chấm
  const handleRestoreTabs = useCallback(() => {
    openTab(current.id);
  }, [current.id, openTab]);

  // Chạy lại animation chuyển trang mỗi lần đổi route
  useEffect(() => {
    setPageVisible(false);
    const timer = setTimeout(() => setPageVisible(true), 60);
    return () => clearTimeout(timer);
  }, [pathname]);

  // ⌘K / Ctrl+K mở bảng lệnh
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

  // Màn hẹp không đủ chỗ cho sidebar → ép về dock
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < SIDEBAR_MIN_WIDTH) setMode("dock");
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div
      style={{ paddingLeft: mode === "sidebar" ? NAV_SIDEBAR_WIDTH : 0 }}
      className="min-h-screen bg-page pb-[200px] font-sans text-main
                 transition-[padding-left] duration-500 ease-expo
                 [background-image:radial-gradient(var(--up-dot)_1px,transparent_1px)]
                 [background-position:-13px_-13px] [background-size:26px_26px]"
    >
      {/* <CommandBar
        pageTitle={current.label}
        userInitials={userInitials}
        onOpenPalette={() => setPaletteOpen(true)}
        onCloseTab={() => handleCloseTab(current.id)}
      /> */}

      <div className="px-5 pt-5">
        <TabBar
          items={tabItems}
          value={current.id}
          onSelect={go}
          onClose={handleCloseTab}
          onCloseOthers={handleCloseOthers}
          onCloseRight={handleCloseRight}
          onCloseAll={closeAllTabs}
          onTogglePin={toggleTabPin}
          onRestore={handleRestoreTabs}
          onNewTab={() => setPaletteOpen(true)}
        />
      </div>

      <main className="mx-auto px-5">
        <header className="mb-[26px] flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="mb-1.5 text-[34px] leading-[1.1] font-extrabold tracking-[-.03em] text-main">
              {current.title}
            </h1>
            <p className="max-w-[52ch] text-[15px] leading-relaxed text-pretty text-muted">
              {current.subtitle}
            </p>
          </div>
          {current.actions && (
            <div className="flex gap-2">{current.actions}</div>
          )}
        </header>

        <div
          className={clsx(
            "transition-[opacity,transform] duration-500 ease-expo",
            pageVisible
              ? "translate-y-0 opacity-100"
              : "translate-y-3.5 opacity-0",
          )}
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

      <CommandPalette
        open={paletteOpen}
        actions={paletteActions}
        onClose={() => setPaletteOpen(false)}
        onRun={(action) => go(action.target)}
      />
    </div>
  );
}
