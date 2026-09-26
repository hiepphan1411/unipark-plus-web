// ============================================================
// Tiện ích ngày cho bộ chọn khoảng thời gian - làm việc với chuỗi 'YYYY-MM-DD' theo giờ máy
// người dùng, tránh lệch 1 ngày khi đổi qua lại Date/UTC
// ============================================================
export interface DateRange {
  from: string;
  to: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/** Số ngày tính cả 2 đầu */
export function rangeLength(range: DateRange): number {
  return Math.round((parseIsoDate(range.to).getTime() - parseIsoDate(range.from).getTime()) / DAY_MS) + 1;
}

/** N ngày gần nhất tính cả hôm nay */
export function lastDays(days: number): DateRange {
  const to = todayIso();
  return { from: addDays(to, -(days - 1)), to };
}

export function formatIsoDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatRange(range: DateRange): string {
  return range.from === range.to
    ? formatIsoDate(range.from)
    : `${formatIsoDate(range.from)} – ${formatIsoDate(range.to)}`;
}

/** Ma trận ngày của 1 tháng, tuần bắt đầu từ Thứ 2; ô ngoài tháng là null */
export function monthGrid(year: number, month: number): (string | null)[] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const total = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= total; day++) cells.push(toIsoDate(new Date(year, month, day)));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export interface DateRangePreset {
  label: string;
  range: () => DateRange;
}

function thisMonth(): DateRange {
  const today = todayIso();
  return { from: `${today.slice(0, 8)}01`, to: today };
}

function previousMonth(): DateRange {
  const lastOfPrev = addDays(`${todayIso().slice(0, 8)}01`, -1);
  return { from: `${lastOfPrev.slice(0, 8)}01`, to: lastOfPrev };
}

/** Preset mặc định của DateRangePicker - màn nào cần bộ khác thì truyền prop presets */
export const DEFAULT_RANGE_PRESETS: DateRangePreset[] = [
  { label: 'Hôm nay', range: () => lastDays(1) },
  { label: '7 ngày qua', range: () => lastDays(7) },
  { label: '30 ngày qua', range: () => lastDays(30) },
  { label: 'Tháng này', range: thisMonth },
  { label: 'Tháng trước', range: previousMonth },
  { label: '90 ngày qua', range: () => lastDays(90) },
];
