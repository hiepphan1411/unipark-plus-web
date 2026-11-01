import { formatIsoDate, parseIsoDate } from '@shared/utils/date-range.utils';
import type { AutoScheduleResult, AutoShiftProposal } from '@shared/models/admin.model';
import { mondayOf } from './auto-schedule';

const MINUTES_PER_DAY = 1440;
const MINUTES_PER_MS = 60_000;
// Giờ đêm 22:00-06:00 tính từ 00:00 ngày bắt đầu ca, cùng mốc với isNightShift ở core
const NIGHT_WINDOWS = [
  [-120, 360],
  [1320, 1800],
  [2760, 3240],
];

export interface ShiftTimes {
  date: string;
  startTime: string;
  endTime: string;
}

export interface GuardShiftTimes extends ShiftTimes {
  guardId: number;
}

/** Ca trong phương án đang sửa, key để nhận diện khi kéo vì hai ca có thể cùng giờ cùng người */
export interface DraftShift extends AutoShiftProposal {
  key: number;
}

/** Lượt ca chưa có người, gộp theo ngày và mẫu ca */
export interface OpenSlot extends Omit<AutoShiftProposal, 'guardId'> {
  missing: number;
}

export interface ScheduleRules {
  minRestHours: number;
  maxHoursPerWeek: number;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Cùng cách tính interval() ở core: ca qua đêm kéo sang ngày sau nên so được với ca hôm sau
function span({ date, startTime, endTime }: ShiftTimes): [number, number] {
  const base = Date.parse(`${date}T00:00:00Z`) / MINUTES_PER_MS;
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  return [base + start, base + (end <= start ? end + MINUTES_PER_DAY : end)];
}

/** Giờ ca lưu theo giờ VN nên so bằng mốc tuyệt đối, không phụ thuộc múi giờ máy admin */
export function hasStarted({ date, startTime }: Pick<ShiftTimes, 'date' | 'startTime'>): boolean {
  return Date.parse(`${date}T${startTime}:00+07:00`) <= Date.now();
}

/** Lỗi cứng của một ô thả, cùng các điều kiện core kiểm khi lưu để admin biết ngay lúc thả */
export function shiftConflict(
  candidate: GuardShiftTimes,
  others: GuardShiftTimes[],
  isOff: (guardId: number, date: string) => boolean,
): string | null {
  const day = formatIsoDate(candidate.date);
  if (hasStarted(candidate)) return `Ca ${candidate.startTime} ngày ${day} đã qua giờ bắt đầu`;
  if (isOff(candidate.guardId, candidate.date)) return `Bảo vệ này nghỉ ngày ${day}`;
  const [start, end] = span(candidate);
  const clash = others.find((other) => {
    if (other.guardId !== candidate.guardId) return false;
    const [otherStart, otherEnd] = span(other);
    return start < otherEnd && otherStart < end;
  });
  return clash ? `Trùng ca ${clash.startTime}–${clash.endTime} ngày ${formatIsoDate(clash.date)} của bảo vệ này` : null;
}

export function toDraft(result: AutoScheduleResult): DraftShift[] {
  return result.proposals.map((proposal, key) => ({ ...proposal, key }));
}

export function toProposals(shifts: DraftShift[]): AutoShiftProposal[] {
  return shifts.map(({ guardId, date, startTime, endTime, location, label }) => ({
    guardId,
    date,
    startTime,
    endTime,
    location,
    label,
  }));
}

function slotKey(slot: Omit<OpenSlot, 'missing'>): string {
  return `${slot.date}|${slot.startTime}|${slot.endTime}|${slot.location ?? ''}|${slot.label}`;
}

// Nhu cầu của kỳ không đổi khi sửa tay: lấy ca đã xếp + ca thiếu lúc chạy rồi trừ đi phương án hiện
// tại, nhờ vậy kéo ca sang ngày khác hay bỏ ca thì ô cũ tự hiện lại ở dòng Thiếu người
export function openSlots(result: AutoScheduleResult, shifts: DraftShift[]): OpenSlot[] {
  const demand = new Map<string, OpenSlot>();
  const add = (slot: Omit<OpenSlot, 'missing'>, count: number) => {
    const key = slotKey(slot);
    const item = demand.get(key);
    if (item) item.missing += count;
    else demand.set(key, { ...slot, missing: count });
  };
  for (const { date, startTime, endTime, location, label } of result.proposals)
    add({ date, startTime, endTime, location, label }, 1);
  for (const { missing, ...slot } of result.unfilled) add(slot, missing);

  for (const shift of shifts) {
    const item = demand.get(slotKey(shift));
    if (item) item.missing--;
  }
  return [...demand.values()].filter((slot) => slot.missing > 0);
}

function isNight(shift: ShiftTimes): boolean {
  const [start, end] = span(shift);
  const from = ((start % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const to = from + (end - start);
  const nightMinutes = NIGHT_WINDOWS.reduce(
    (sum, [windowStart, windowEnd]) => sum + Math.max(0, Math.min(to, windowEnd) - Math.max(from, windowStart)),
    0,
  );
  return nightMinutes * 2 >= end - start;
}

function isWeekend(date: string): boolean {
  const day = parseIsoDate(date).getDay();
  return day === 0 || day === 6;
}

function ownShifts(guardId: number, result: AutoScheduleResult, shifts: DraftShift[]): ShiftTimes[] {
  return [...result.kept, ...shifts].filter((shift) => shift.guardId === guardId);
}

/** Tải từng người theo phương án đang sửa, số liệu trong kết quả chỉ đúng với bản gốc từ server */
export function guardLoads(result: AutoScheduleResult, shifts: DraftShift[]) {
  return result.guards.map(({ guard, targetHours }) => {
    const own = ownShifts(guard.id, result, shifts);
    const minutes = own.reduce((sum, shift) => {
      const [start, end] = span(shift);
      return sum + end - start;
    }, 0);
    return {
      guard,
      targetHours,
      shifts: own.length,
      hours: minutes / 60,
      nights: own.filter(isNight).length,
      weekends: own.filter((shift) => isWeekend(shift.date)).length,
    };
  });
}

/** Sửa tay và chia đều được vượt ràng buộc mềm, chỉ báo cho admin thấy chứ không chặn */
export function ruleWarnings(result: AutoScheduleResult, shifts: DraftShift[], rules: ScheduleRules) {
  const minRest = rules.minRestHours * 60;
  let shortRest = 0;
  let overWeek = 0;
  let peakWeekHours = 0;

  for (const { guard } of result.guards) {
    const own = ownShifts(guard.id, result, shifts);
    const spans = own.map(span).sort((a, b) => a[0] - b[0]);
    spans.forEach(([start], index) => {
      if (index > 0 && start - spans[index - 1][1] < minRest) shortRest++;
    });

    const weeks = new Map<string, number>();
    for (const shift of own) {
      const [start, end] = span(shift);
      const week = mondayOf(shift.date);
      weeks.set(week, (weeks.get(week) ?? 0) + (end - start) / 60);
    }
    const peak = Math.max(0, ...weeks.values());
    peakWeekHours = Math.max(peakWeekHours, peak);
    if (peak > rules.maxHoursPerWeek) overWeek++;
  }
  return { shortRest, overWeek, peakWeekHours };
}
