import clsx from 'clsx';
import { Field, Select, TextInput } from '@shared/ui/form/fields';
import { GATE_OVERRIDE_REASONS, OVERRIDE_IDENTITY_PROOFS, type OverrideIdentityProof } from '@shared/models/gate-audit.model';
import type { OverrideDraft } from '../libs/use-override-draft';

/**
 * Lý do can thiệp (bắt buộc), ghi chú, và giấy tờ đã đối chiếu khi cho xe đã đăng ký ra mà không
 * có thẻ/điện thoại của chủ. Mọi giá trị ở đây đi vào nhật ký can thiệp cổng kèm tên bảo vệ.
 */
export function OverrideReasonFields({
  idPrefix,
  draft,
  onChange,
  needIdentity,
}: {
  idPrefix: string;
  draft: OverrideDraft;
  onChange: (draft: OverrideDraft) => void;
  needIdentity: boolean;
}) {
  const noteRequired = draft.reason === 'OTHER';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <span className="px-1 text-[13px] font-medium text-muted">
          Lý do can thiệp<span className="text-danger"> *</span>
        </span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Lý do can thiệp">
          {GATE_OVERRIDE_REASONS.map((option) => {
            const active = draft.reason === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                id={`${idPrefix}-reason-${option.value.toLowerCase()}`}
                onClick={() => onChange({ ...draft, reason: option.value })}
                className={clsx(
                  'h-8 rounded-full px-3.5 text-[13.5px] font-semibold whitespace-nowrap',
                  'transition-[background-color,color] duration-200 ease-expo',
                  active ? 'bg-ink text-on-ink' : 'bg-accent text-body hover:text-main'
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {needIdentity && (
        <Field label="Giấy tờ đã đối chiếu với chủ xe" required htmlFor={`${idPrefix}-identity`}>
          <Select
            id={`${idPrefix}-identity`}
            value={draft.identityProof ?? ''}
            placeholder="Chọn giấy tờ"
            onChange={(e) =>
              onChange({ ...draft, identityProof: (e.target.value || null) as OverrideIdentityProof | null })
            }
          >
            {OVERRIDE_IDENTITY_PROOFS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <Field label="Ghi chú" required={noteRequired} htmlFor={`${idPrefix}-note`}>
        <TextInput
          id={`${idPrefix}-note`}
          value={draft.note}
          maxLength={300}
          placeholder={noteRequired ? 'Ghi rõ lý do' : 'Không bắt buộc'}
          onChange={(e) => onChange({ ...draft, note: e.target.value })}
        />
      </Field>
    </div>
  );
}
