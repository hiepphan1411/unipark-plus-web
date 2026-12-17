import { useCallback, useState } from 'react';
import {
  OVERRIDE_NOTE_MIN_LENGTH,
  type GateOverrideContext,
  type GateOverrideReason,
  type OverrideIdentityProof,
} from '@shared/models/gate-audit.model';

export interface OverrideDraft {
  reason: GateOverrideReason | null;
  note: string;
  identityProof: OverrideIdentityProof | null;
}

/**
 * Lý do + giấy tờ của một lượt cho xe vào/ra bằng tay. Backend kiểm lại đúng các luật này
 * (gate-audit.service.ts) - ở đây chỉ để khoá nút khi còn thiếu, đỡ một vòng gọi API lỗi.
 */
export function useOverrideDraft(initialReason: GateOverrideReason | null = null) {
  const [draft, setDraft] = useState<OverrideDraft>({ reason: initialReason, note: '', identityProof: null });

  const reset = useCallback(
    (reason: GateOverrideReason | null = null) => setDraft({ reason, note: '', identityProof: null }),
    []
  );

  return { draft, setDraft, reset };
}

/** null = đủ điều kiện gửi; còn lại là việc bảo vệ còn phải làm. */
export function missingOverrideField(draft: OverrideDraft, needIdentity: boolean): string | null {
  if (!draft.reason) return 'Chọn lý do can thiệp';
  if (draft.reason === 'OTHER' && draft.note.trim().length < OVERRIDE_NOTE_MIN_LENGTH) {
    return 'Ghi rõ lý do khác';
  }
  if (needIdentity && !draft.identityProof) return 'Chọn giấy tờ đã đối chiếu với chủ xe';
  return null;
}

export function toOverrideContext(draft: OverrideDraft, needIdentity: boolean): GateOverrideContext {
  const note = draft.note.trim();
  return {
    reason: draft.reason ?? 'OTHER',
    ...(note ? { note } : {}),
    ...(needIdentity && draft.identityProof ? { identityProof: draft.identityProof } : {}),
  };
}
