import { addDays, parseIsoDate, todayIso, toIsoDate } from '@shared/utils/date-range.utils';
import type { AutoSchedulePayload, GuardLeave, ShiftTemplate } from '@shared/models/admin.model';

export const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function mondayOf(iso: string): string {
  const day = (parseIsoDate(iso).getDay() + 6) % 7;
  return addDays(iso, -day);
}

export type TemplateDraft = Omit<ShiftTemplate, 'location'> & { key: number; location: string };

export interface AutoScheduleConfig {
  from: string;
  to: string;
  templates: TemplateDraft[];
  guardIds: number[];
  leaves: GuardLeave[];
  minRestHours: number;
  maxHoursPerWeek: number;
  maxConsecutiveDays: number;
  replaceExisting: boolean;
}

// Ba ca 8 giờ phủ kín ngày, trùng với ca mẫu của form xếp tay
const DEFAULT_TEMPLATES: TemplateDraft[] = [
  { key: 1, label: 'Sáng', startTime: '06:00', endTime: '14:00', required: 1, location: '' },
  { key: 2, label: 'Chiều', startTime: '14:00', endTime: '22:00', required: 1, location: '' },
  { key: 3, label: 'Đêm', startTime: '22:00', endTime: '06:00', required: 1, location: '' },
];

export const MAX_TEMPLATES = 8;

export const PERIOD_PRESETS: { label: string; range: () => { from: string; to: string } }[] = [
  {
    label: 'Tuần này',
    range: () => {
      const today = todayIso();
      return { from: today, to: addDays(mondayOf(today), 6) };
    },
  },
  {
    label: 'Tuần sau',
    range: () => {
      const from = addDays(mondayOf(todayIso()), 7);
      return { from, to: addDays(from, 6) };
    },
  },
  {
    label: 'Tháng sau',
    range: () => {
      const now = parseIsoDate(todayIso());
      return {
        from: toIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 1)),
        to: toIsoDate(new Date(now.getFullYear(), now.getMonth() + 2, 0)),
      };
    },
  },
];

export function defaultConfig(guardIds: number[]): AutoScheduleConfig {
  return {
    ...PERIOD_PRESETS[1].range(),
    templates: DEFAULT_TEMPLATES,
    guardIds,
    leaves: [],
    // Mặc định theo Bộ luật Lao động: nghỉ 12 giờ khi chuyển ca, 48 giờ một tuần, nghỉ 1 ngày mỗi tuần
    minRestHours: 12,
    maxHoursPerWeek: 48,
    maxConsecutiveDays: 6,
    replaceExisting: false,
  };
}

const inRange = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max;

// Cùng giới hạn với DTO ở core: chặn sớm ở đây để admin không gặp thông báo validate tiếng Anh
export function isConfigValid(config: AutoScheduleConfig): boolean {
  return (
    Boolean(config.from && config.to) &&
    config.from <= config.to &&
    config.guardIds.length > 0 &&
    config.templates.length > 0 &&
    config.templates.every(
      (t) => t.label.trim() && t.startTime && t.endTime && t.startTime !== t.endTime && inRange(t.required, 1, 10),
    ) &&
    inRange(config.minRestHours, 0, 24) &&
    inRange(config.maxHoursPerWeek, 8, 84) &&
    inRange(config.maxConsecutiveDays, 1, 14)
  );
}

// Ngày nghỉ ngoài kỳ hoặc của người đã bỏ chọn không còn ý nghĩa, lọc đi để khỏi gửi dữ liệu thừa
export function toPayload(config: AutoScheduleConfig): AutoSchedulePayload {
  return {
    ...config,
    templates: config.templates.map(({ label, startTime, endTime, required, location }) => ({
      label: label.trim(),
      startTime,
      endTime,
      required,
      location: location.trim() || undefined,
    })),
    leaves: config.leaves.filter(
      (l) => l.date >= config.from && l.date <= config.to && config.guardIds.includes(l.guardId),
    ),
  };
}
