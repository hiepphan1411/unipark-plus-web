import { useState } from 'react';
import { Button } from '@shared/ui/Button';
import { Icon } from '@shared/ui/layout';
import { Modal } from '@shared/ui/Overlay';
import { matchPlates } from '../libs/plate-format';
import { useParkedPlates, type PlatePrompt } from '../libs/use-plate-prompt';
import { missingOverrideField, toOverrideContext, useOverrideDraft } from '../libs/use-override-draft';
import { useVehicleOwnerLookup } from '../libs/use-vehicle-owner-lookup';
import type { GateOverrideContext } from '@shared/models/gate-audit.model';
import { OverrideReasonFields } from './OverrideReasonFields';
import { ErrorBanner } from './gate-console-parts';
import { PlateInput, PlateOwnerPreview } from './PlateInput';

function subtitleOf(prompt: PlatePrompt): string {
  if (prompt.attemptCount >= 3) return `AI thất bại ${prompt.attemptCount} lần liên tiếp, cần bảo vệ xác nhận biển số.`;
  if (prompt.attemptCount > 0) return `AI chưa đọc được biển số (lần ${prompt.attemptCount}/3). Nhập biển số hoặc để khách quẹt lại thẻ.`;
  return 'Không lấy được ảnh từ camera. Bảo vệ xem xe thật rồi nhập biển số.';
}

export function PlateEntryDialog({
  direction,
  prompt,
  image,
  isSubmitting,
  errorMessage,
  onSubmit,
  onClose,
}: {
  direction: 'entry' | 'exit';
  prompt: PlatePrompt;
  image: string | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (plate: string, context: GateOverrideContext) => void;
  onClose: () => void;
}) {
  const isExit = direction === 'exit';
  const [plate, setPlate] = useState(prompt.detectedPlate ?? '');
  const { plates: parkedPlates, isLoaded } = useParkedPlates(isExit);
  const trimmed = plate.trim();
  const suggestions = matchPlates([...prompt.candidatePlates, ...(isExit ? parkedPlates : [])], trimmed);
  // Đang gõ dở thì vẫn còn gợi ý khớp - chỉ cảnh báo khi không còn xe nào khớp
  const notInLot = isExit && isLoaded && trimmed.length > 0 && suggestions.length === 0;
  // Có thẻ/điện thoại của chủ đi kèm thì AI đọc lỗi là đủ lý do; không có thì phải mặc định khác
  const { draft, setDraft } = useOverrideDraft(prompt.cardUid ? 'PLATE_UNREADABLE' : null);
  const { result: owner } = useVehicleOwnerLookup(trimmed);
  const needIdentity = isExit && !prompt.cardUid && !!owner?.owner;
  const missing = missingOverrideField(draft, needIdentity);

  const submit = () => {
    if (trimmed && !missing && !isSubmitting) onSubmit(trimmed, toOverrideContext(draft, needIdentity));
  };

  return (
    <Modal
      open
      width="lg"
      title={isExit ? 'Nhập biển số xe ra' : 'Nhập biển số xe vào'}
      subtitle={subtitleOf(prompt)}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="neutral" onClick={onClose}>
            {prompt.cardUid && prompt.attemptCount < 3 ? 'Để khách quẹt lại' : 'Đóng'}
          </Button>
          <Button
            type="button"
            id="plate-dialog-submit-btn"
            isLoading={isSubmitting}
            disabled={!trimmed || !!missing || isSubmitting}
            leftIcon={<Icon name="check" size={18} strokeWidth={2.2} />}
            onClick={submit}
          >
            {isExit ? 'Xác nhận cho xe ra' : 'Xác nhận cho xe vào'}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-black">
          {image ? (
            <img src={image} alt="Ảnh camera lượt này" className="absolute inset-0 h-full w-full object-contain" />
          ) : (
            <div className="absolute inset-0 grid place-items-center p-6 text-center text-[13px] text-white/70">
              Lượt này chưa có ảnh camera
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <PlateInput
            id="plate-dialog-input"
            autoFocus
            value={plate}
            onChange={setPlate}
            onSubmit={submit}
            suggestions={suggestions}
            suggestionLabel={isExit ? 'Xe đang trong bãi' : 'Xe đã đăng ký của chủ thẻ'}
          />
          {notInLot ? (
            <p className="px-1 text-[13px] font-medium text-warning">Biển số này không có trong bãi.</p>
          ) : (
            <PlateOwnerPreview plate={trimmed} guestText="Xe chưa đăng ký, sẽ ghi nhận là khách vãng lai." />
          )}
          <OverrideReasonFields
            idPrefix={`plate-dialog-${direction}`}
            draft={draft}
            onChange={setDraft}
            needIdentity={needIdentity}
          />
          {errorMessage && <ErrorBanner text={errorMessage} />}
        </div>
      </div>
    </Modal>
  );
}
