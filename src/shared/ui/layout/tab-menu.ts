import type { TabMenuItem } from './TabContextMenu';

export interface TabMenuHandlers {
  onClose: (id: string) => void;
  onCloseOthers: (id: string) => void;
  onCloseRight: (id: string) => void;
  onCloseAll: () => void;
  onTogglePin: (id: string) => void;
}

// Menu chuột phải dùng chung cho thanh tab nổi và cột tab
export function buildTabMenu(
  items: { id: string; pinned?: boolean }[],
  targetId: string,
  handlers: TabMenuHandlers,
): TabMenuItem[] {
  const at = items.findIndex((t) => t.id === targetId);
  const target = items[at];
  if (!target) return [];

  return [
    {
      key: 'pin',
      label: target.pinned ? 'Bỏ ghim tab' : 'Ghim tab',
      icon: 'pinned',
      onSelect: () => handlers.onTogglePin(target.id),
    },
    {
      key: 'close',
      label: 'Đóng tab',
      icon: 'close',
      separated: true,
      onSelect: () => handlers.onClose(target.id),
    },
    {
      key: 'others',
      label: 'Đóng các tab khác',
      icon: 'closeOthers',
      disabled: !items.some((t) => t.id !== target.id && !t.pinned),
      onSelect: () => handlers.onCloseOthers(target.id),
    },
    {
      key: 'right',
      label: 'Đóng các tab phía sau',
      icon: 'chevronRight',
      disabled: !items.slice(at + 1).some((t) => !t.pinned),
      onSelect: () => handlers.onCloseRight(target.id),
    },
    {
      key: 'all',
      label: 'Đóng tất cả tab',
      icon: 'close',
      danger: true,
      separated: true,
      onSelect: handlers.onCloseAll,
    },
  ];
}
