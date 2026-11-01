import type { MonitorRules } from '@shared/models/parking-monitor.model';

export type RulesDraft = Partial<Record<keyof MonitorRules, string>>;

export function rulesToDraft(rules: Partial<MonitorRules> | null | undefined): RulesDraft {
  return Object.fromEntries(Object.entries(rules ?? {}).map(([k, v]) => [k, String(v)])) as RulesDraft;
}

/** Chỉ gửi trường người dùng đã nhập - trường trống = dùng giá trị kế thừa (nhà xe / hệ thống). */
export function draftToRules(draft: RulesDraft): Partial<MonitorRules> {
  const out: Partial<MonitorRules> = {};
  for (const [key, value] of Object.entries(draft)) {
    if (value !== undefined && value.trim() !== '' && Number.isFinite(Number(value))) {
      out[key as keyof MonitorRules] = Number(value);
    }
  }
  return out;
}
