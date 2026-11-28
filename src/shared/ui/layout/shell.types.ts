import type { ReactNode } from 'react';
import type { IconName } from './icon-paths';

export interface ShellScreen {
  /** Khoá nội bộ, dùng cho nav + bảng lệnh (không phải route) */
  id: string;
  /** Route thật của react-router, khai trong ROUTES của api.constants.ts */
  path: string;
  /** Nhãn ngắn hiện trên nav và chip của command bar */
  label: string;
  /** Tiêu đề lớn ở đầu trang */
  title: string;
  /** Icon trên PillNav */
  icon: IconName;
  /** Icon trên dock/sidebar, mặc định lấy theo icon */
  dockIcon?: IconName;
  /** Hiện trên PillNav giữa đỉnh */
  inPill?: boolean;
  /** Hiện trên dock/sidebar */
  inDock?: boolean;
  /** Chấm nhỏ báo có nội dung mới */
  badge?: boolean;
  /** Nút hành động bên phải tiêu đề trang */
  actions?: ReactNode;
  /** Nhóm (thư mục) chứa màn này trên menu - khai trong NAV_GROUPS */
  group?: string;
}

/** Một thư mục trên menu điều hướng, gom các màn cùng đối tượng nghiệp vụ */
export interface NavGroup {
  id: string;
  label: string;
  icon: IconName;
}
