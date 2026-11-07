import { useState } from 'react';
import { Field, TextInput } from '@shared/ui/form/fields';
import type { MonitorRules } from '@shared/models/parking-monitor.model';
import type { RulesDraft } from '../libs/rules-draft';
import { RULE_FIELDS_ADVANCED, RULE_FIELDS_MAIN, type RuleField } from '../libs/parking-monitor.labels';

function RuleInput({ field, draft, inherited, onChange }: { field: RuleField; draft: RulesDraft; inherited?: number; onChange: (d: RulesDraft) => void }) {
  const id = `rule-${field.key}`;
  return (
    <Field label={`${field.label}${field.unit ? ` (${field.unit})` : ''}`} htmlFor={id}>
      <TextInput
        id={id}
        type="number"
        step={field.step}
        min={field.min}
        max={field.max}
        value={draft[field.key] ?? ''}
        placeholder={inherited !== undefined ? `${inherited} (kế thừa)` : undefined}
        onChange={(e) => onChange({ ...draft, [field.key]: e.target.value })}
      />
    </Field>
  );
}

// ============================================================
// RulesEditor - ngưỡng giám sát ghi đè theo cấp (hệ thống → nhà xe → vùng). Ô trống hiện giá trị
// đang kế thừa làm placeholder; nhóm nâng cao gấp lại cho gọn.
// ============================================================
export function RulesEditor({ draft, inherited, onChange }: { draft: RulesDraft; inherited?: MonitorRules; onChange: (d: RulesDraft) => void }) {
  const [advanced, setAdvanced] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {RULE_FIELDS_MAIN.map((f) => (
          <RuleInput key={f.key} field={f} draft={draft} inherited={inherited?.[f.key]} onChange={onChange} />
        ))}
      </div>
      <button type="button" onClick={() => setAdvanced((v) => !v)} className="self-start rounded-full px-1 text-[13.5px] font-semibold text-brand hover:underline">
        {advanced ? 'Ẩn ngưỡng nâng cao' : 'Ngưỡng nâng cao (PDI, xác nhận m/n, định danh, xê dịch…)'}
      </button>
      {advanced && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {RULE_FIELDS_ADVANCED.map((f) => (
            <RuleInput key={f.key} field={f} draft={draft} inherited={inherited?.[f.key]} onChange={onChange} />
          ))}
        </div>
      )}
    </div>
  );
}
