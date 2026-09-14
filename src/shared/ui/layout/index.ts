// ============================================================
// Barrel của shell - màn hình chỉ import từ '@shared/ui/layout',
// không import thẳng từng file.
// ============================================================
export { AppShell } from './AppShell';
export { CommandBar } from './CommandBar';
export { CommandPalette } from './CommandPalette';
export { ConfirmDialog } from './ConfirmDialog';
export { DataGrid } from './DataGrid';
export { Drawer } from './Drawer';
export { EmptyState } from './EmptyState';
export { FilterBar } from './FilterBar';
export { Icon } from './Icon';
export { ICON_PATHS } from './icon-paths';
export { NavMenu, NAV_SIDEBAR_WIDTH } from './NavMenu';
export { Panel } from './Panel';
export { PillNav } from './PillNav';
export { StatCard } from './StatCard';
export { StatusBadge } from './StatusBadge';
export { TabBar } from './TabBar';
export { TabContextMenu } from './TabContextMenu';
export { ShellButton } from './ShellButton';

export type { DataGridColumn } from './DataGrid';
export type { FilterConfig } from './FilterBar';
export type { IconName } from './icon-paths';
export type { NavMenuItem, NavMenuMode } from './NavMenu';
export type { PaletteAction } from './CommandPalette';
export type { PillNavItem } from './PillNav';
export type { TabBarItem } from './TabBar';
export type { TabMenuItem } from './TabContextMenu';
export type { ShellScreen } from './shell.types';
