// ============================================================
// Định dạng hiển thị dùng chung theo vi-VN
// ============================================================
const NUMBER = new Intl.NumberFormat('vi-VN');

export function formatMoney(value: number | string | null | undefined): string {
  const amount = Number(value ?? 0);
  return `${NUMBER.format(Math.round(amount))}đ`;
}

export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '–';
  return new Date(iso).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '–';
  // Chuỗi 'YYYY-MM-DD' không có giờ - đổi thẳng để không lệch múi giờ
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }
  return new Date(iso).toLocaleDateString('vi-VN');
}

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return '–';
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} giờ ${rest} phút` : `${hours} giờ`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
