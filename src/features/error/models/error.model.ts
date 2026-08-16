import type { LucideIcon } from 'lucide-react';
import {
  Search,
  Lock,
  ServerCrash,
  WifiOff,
  TriangleAlert,
} from 'lucide-react';

// ============================================================
// Error variants
// ============================================================
export type ErrorVariant = '404' | '403' | '500' | 'network' | 'unknown';

export interface ErrorPageProps {
  variant?: ErrorVariant;
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export interface ErrorConfig {
  code: string;
  title: string;
  description: string;
  /** Lucide icon component */
  Icon: LucideIcon;
  accent: string;
  accentAlpha: string;
}

export const ERROR_CONFIGS: Record<ErrorVariant, ErrorConfig> = {
  '404': {
    code: '404',
    title: 'Trang không tồn tại',
    description:
      'Trang bạn đang tìm kiếm không tồn tại hoặc đã bị xóa. Hãy kiểm tra lại đường dẫn.',
    Icon: Search,
    accent: '#7c3aed',
    accentAlpha: 'rgba(124,58,237,0.12)',
  },
  '403': {
    code: '403',
    title: 'Truy cập bị từ chối',
    description:
      'Bạn không có quyền truy cập vào tài nguyên này. Vui lòng liên hệ quản trị viên.',
    Icon: Lock,
    accent: '#f59e0b',
    accentAlpha: 'rgba(245,158,11,0.12)',
  },
  '500': {
    code: '500',
    title: 'Lỗi máy chủ',
    description:
      'Máy chủ gặp sự cố. Chúng tôi đang nỗ lực khắc phục. Vui lòng thử lại sau ít phút.',
    Icon: ServerCrash,
    accent: '#ef4444',
    accentAlpha: 'rgba(239,68,68,0.12)',
  },
  network: {
    code: 'NET',
    title: 'Mất kết nối',
    description:
      'Không thể kết nối đến máy chủ. Hãy kiểm tra kết nối mạng và thử lại.',
    Icon: WifiOff,
    accent: '#3b82f6',
    accentAlpha: 'rgba(59,130,246,0.12)',
  },
  unknown: {
    code: 'ERR',
    title: 'Đã xảy ra lỗi',
    description:
      'Đã có lỗi không xác định. Vui lòng thử lại hoặc liên hệ hỗ trợ.',
    Icon: TriangleAlert,
    accent: '#64748b',
    accentAlpha: 'rgba(100,116,139,0.12)',
  },
};
