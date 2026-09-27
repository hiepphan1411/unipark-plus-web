// ============================================================
// Barrel của shell - màn hình chỉ import từ '@shared/ui/layout',
// không import thẳng từng file.
// ============================================================
export { AppShell } from './AppShell';
export { CommandBar } from './CommandBar';
export { CommandPalette } from './CommandPalette';
export { Icon } from './Icon';
export { ICON_PATHS } from './icon-paths';
export { NavMenu, NAV_SIDEBAR_WIDTH } from './NavMenu';
export { Panel } from './Panel';
export { PillNav } from './PillNav';
export { TabBar } from './TabBar';
export { TabSidebar } from './TabSidebar';
export { TabContextMenu } from './TabContextMenu';
export { ShellButton } from './ShellButton';

export type { IconName } from './icon-paths';
export type { NavMenuItem, NavMenuMode } from './NavMenu';
export type { PaletteAction } from './CommandPalette';
export type { PillNavItem } from './PillNav';
export type { TabBarItem } from './TabBar';
export type { TabMenuItem } from './TabContextMenu';
export type { NavGroup, ShellScreen } from './shell.types';
