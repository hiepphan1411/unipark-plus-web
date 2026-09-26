// Định dạng số liệu dashboard theo vi-VN

const COMPACT = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });
const NUMBER = new Intl.NumberFormat('vi-VN');

export function formatMoney(value: number): string {
  return `${NUMBER.format(Math.round(value))}đ`;
}

/** Tiền rút gọn cho trục/ô nhỏ: 1,2 Tr */
export function formatMoneyCompact(value: number): string {
  return value === 0 ? '0' : COMPACT.format(value);
}

export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

/** % thay đổi so với kỳ trước; null khi kỳ trước = 0 (không chia được) */
export function percentChange(value: number, previous: number): number | null {
  if (previous === 0) return value === 0 ? 0 : null;
  return ((value - previous) / previous) * 100;
}

/** '2026-09-26' -> '26/09' */
export function formatDayLabel(date: string): string {
  const [, month, day] = date.split('-');
  return `${day}/${month}`;
}

export function formatClock(iso: string | number): string {
  return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}
