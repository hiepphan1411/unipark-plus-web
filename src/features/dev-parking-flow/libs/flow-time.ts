// Chuyển qua lại giữa Date và giá trị của <input type="datetime-local"> (giờ máy người dùng).
export function toInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromInputValue(value: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Mốc giờ nhanh để test tính phí - `base` là giờ vào của phiên. */
export function exitPresets(base: Date): { label: string; hint: string; value: Date }[] {
  const at = (days: number, hours: number, minutes = 0) => {
    const date = new Date(base);
    date.setDate(date.getDate() + days);
    date.setHours(hours, minutes, 0, 0);
    return date;
  };
  const plusHours = (hours: number) => new Date(base.getTime() + hours * 3_600_000);
  return [
    { label: '+2 giờ', hint: 'trong ngày', value: plusHours(2) },
    { label: '23:30 hôm đó', hint: 'sát 0h', value: at(0, 23, 30) },
    { label: '7:00 sáng mai', hint: 'qua đêm', value: at(1, 7) },
    { label: '+2 ngày', hint: 'qua đêm', value: plusHours(48) },
  ];
}
