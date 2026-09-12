import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { clsx } from "clsx";
import { CommandBar } from "./CommandBar";
import { CommandPalette } from "./CommandPalette";
import type { PaletteAction } from "./CommandPalette";
import { NavMenu, NAV_SIDEBAR_WIDTH } from "./NavMenu";
import type { NavMenuMode } from "./NavMenu";
import { PillNav } from "./PillNav";
import type { ShellScreen } from "./shell.types";

// ============================================================
// AppShell - khung hệ thống của web quản trị.
//
//   CommandBar (sticky)  → thanh ink + chip màn đang mở + nút ⌘K
//   PillNav              → 5 màn chính, indicator trượt
//   <Outlet />           → nội dung màn, fade + translateY mỗi lần đổi route
//   NavMenu              → dock nổi dưới đáy, bấm < đổi thành sidebar trái
//   CommandPalette       → overlay ⌘K
//
// Shell KHÔNG giữ state trang: màn đang mở suy ra từ useLocation(), mọi điều
// hướng đi qua react-router nên deep-link và nút back của trình duyệt vẫn đúng.
// ============================================================
interface AppShellProps {
  screens: ShellScreen[];
  /** Chữ viết tắt trên avatar của command bar */
  userInitials?: string;
}

/** Dưới ngưỡng này sidebar chiếm hết màn hình nên luôn ép về dock */
const SIDEBAR_MIN_WIDTH = 1024;

export function AppShell({ screens, userInitials }: AppShellProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [mode, setMode] = useState<NavMenuMode>("dock");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);

  // Lịch sử màn đã mở (tối đa 8) để nút × trên command bar biết quay về đâu
  const historyRef = useRef<string[]>([]);

  const current = useMemo(
    () => screens.find((s) => s.path === pathname) ?? screens[0],
    [screens, pathname],
  );

  const pillItems = useMemo(
    () =>
      screens
        .filter((s) => s.inPill)
        .map((s) => ({
          id: s.id,
          label: s.label,
          icon: s.icon,
          badge: s.badge,
        })),
    [screens],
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

  // Đóng chip trên command bar → quay về màn gần nhất trong lịch sử
  const closeTab = useCallback(() => {
    const previous = [...historyRef.current]
      .reverse()
      .find((p) => p !== pathname);
    const fallback = screens.find((s) => s.path !== pathname);
    historyRef.current = historyRef.current.filter((p) => p !== pathname);
    const next = previous ?? fallback?.path;
    if (next) navigate(next);
  }, [pathname, screens, navigate]);

  // Ghi lịch sử + chạy lại animation chuyển trang mỗi lần đổi route
  useEffect(() => {
    const stack = historyRef.current;
    if (stack[stack.length - 1] !== pathname) {
      stack.push(pathname);
      if (stack.length > 8) stack.shift();
    }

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
        onCloseTab={closeTab}
      /> */}

      <div className="flex justify-center px-5 pt-5">
        <div className="max-w-full overflow-x-auto">
          <PillNav items={pillItems} value={current.id} onChange={go} />
        </div>
      </div>

      <main className="mx-auto max-w-[1100px] px-5 pt-10">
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
