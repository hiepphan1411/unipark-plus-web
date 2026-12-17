import { useEffect, useRef, useState } from 'react';
import { useManualCheckinOverride } from '../libs/use-manual-checkin-override';
import { usePlatePrompt } from '../libs/use-plate-prompt';
import {
  ENTRY_STEPS,
  hasFailed,
  stepsForDisplay,
  type GateFlowRun,
  type GateMode,
} from '../libs/gate-flow-run';
import { Button } from '@shared/ui/Button';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { FlowStrip } from '@shared/ui/flow';
import { Icon } from '@shared/ui/layout';
import { MonitorColumn } from '@shared/ui/MonitorColumn';
import { PlateTag } from '@shared/ui/PlateTag';
import { formatDateTime } from '@shared/utils/format.utils';
import type {
  GateEntryAttemptEvent,
  ManualOverridePressedEvent,
} from '@shared/models/gate-monitor.model';
import {
  AlreadyParkedDialog,
  Banner,
  ErrorBanner,
  GateColumnAside,
  ImageSlot,
  ResultLine,
  type AlreadyParkedNotice,
  type BannerInfo,
} from './gate-console-parts';
import { PlateEntryDialog } from './PlateEntryDialog';
import { OverrideReasonFields } from './OverrideReasonFields';
import { missingOverrideField, toOverrideContext, useOverrideDraft } from '../libs/use-override-draft';
import { GATE_OVERRIDE_REASONS, type GateOverrideContext } from '@shared/models/gate-audit.model';
import { PlateInput, PlateOwnerPreview } from './PlateInput';

export function EntryColumn({
  latestEvent,
  overrideAlert,
  run,
  isConnected,
  focus,
  onWalkIn,
  walkInStarting,
  walkInDisabled,
}: {
  latestEvent: GateEntryAttemptEvent | null;
  overrideAlert: ManualOverridePressedEvent | null;
  run: GateFlowRun | null;
  isConnected: boolean;
  focus: boolean;
  onWalkIn: () => void;
  walkInStarting: boolean;
  walkInDisabled: boolean;
}) {
  const [mode, setMode] = useState<GateMode>('auto');
  const [plate, setPlate] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [parkedNotice, setParkedNotice] = useState<AlreadyParkedNotice | null>(null);
  // runId của lượt đang chạy lúc sự kiện kết quả tới - lượt mới bắt đầu thì kết quả cũ hết hiệu lực
  const [eventRunId, setEventRunId] = useState<string | null>(null);
  const plateDirtyRef = useRef(false);
  const { draft, setDraft, reset: resetDraft } = useOverrideDraft();
  const draftMissing = missingOverrideField(draft, false);

  const {
    submitOverride,
    result: overrideResult,
    isLoading: isSubmittingOverride,
    errorMessage: overrideError,
    isAlreadyParked,
    reset: resetOverride,
  } = useManualCheckinOverride();
  const { prompt, dismiss } = usePlatePrompt(latestEvent, run, isSubmittingOverride);

  useEffect(() => {
    if (!latestEvent) return;
    setEventRunId(run?.runId ?? null);
    // Sự kiện của chính lượt xác nhận tay tới trước response - chưa được xoá kết quả đang chờ
    if (!isSubmittingOverride) resetOverride();
    if (!plateDirtyRef.current && latestEvent.detectedPlate) setPlate(latestEvent.detectedPlate);

    if (latestEvent.outcome === 'ALREADY_PARKED' && latestEvent.activeSession) {
      setParkedNotice({
        ownerName: latestEvent.cardOwner?.fullName ?? latestEvent.cardOwner?.email ?? null,
        plate: latestEvent.activeSession.entryPlate,
        entryTime: latestEvent.activeSession.entryTime,
        sessionId: latestEvent.activeSession.id,
        blockedBy: latestEvent.blockedBy ?? 'ACCOUNT',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestEvent]);

  useEffect(() => {
    if (overrideAlert || latestEvent?.outcome === 'LOW_REPUTATION') setMode('manual');
    if (latestEvent?.outcome === 'LOW_REPUTATION') resetDraft('RESTRICTED_ACCOUNT');
  }, [overrideAlert, latestEvent, resetDraft]);

  useEffect(() => {
    if (isAlreadyParked && overrideError) {
      setParkedNotice({ ownerName: null, message: overrideError });
    }
  }, [isAlreadyParked, overrideError]);

  const handlePlateChange = (value: string) => {
    plateDirtyRef.current = true;
    setPlate(value);
    resetOverride();
  };

  const submit = (
    cardUid: string | null,
    plateText: string,
    context: GateOverrideContext,
    onSuccess?: () => void
  ) => {
    submitOverride(
      { plate: plateText, ...context, ...(cardUid ? { cardUid } : {}) },
      {
        onSuccess: () => {
          setPlate('');
          plateDirtyRef.current = false;
          resetDraft();
          setMode('auto');
          onSuccess?.();
        },
      }
    );
  };

  const handleConfirm = () => {
    setConfirmOpen(false);
    submit(null, plate.trim(), toOverrideContext(draft, false));
  };

  const currentEvent = latestEvent && eventRunId === (run?.runId ?? null) ? latestEvent : null;
  const banner = resolveEntryBanner(currentEvent, overrideAlert);
  const matched = currentEvent?.outcome === 'MATCHED' && currentEvent.session ? currentEvent : null;

  return (
    <MonitorColumn
      title="Vào bãi"
      focus={focus}
      compact={mode === 'manual'}
      aside={
        <GateColumnAside
          mode={mode}
          onModeChange={setMode}
          onWalkIn={onWalkIn}
          walkInStarting={walkInStarting}
          walkInDisabled={walkInDisabled}
        />
      }
      media={
        <ImageSlot
          label="Ảnh xe vào"
          src={currentEvent?.entryImage ?? null}
          plate={matched?.session?.entryPlate ?? currentEvent?.detectedPlate}
          emptyText={run ? 'Lượt này chưa có ảnh' : 'Chưa có lượt quét'}
          icon="scan"
        />
      }
    >
      {banner && <Banner {...banner} />}

      {mode === 'auto' ? (
        <>
          <FlowStrip
            title="Quy trình vào bãi"
            defs={ENTRY_STEPS}
            steps={stepsForDisplay(run, ENTRY_STEPS)}
            isRunning={!!run && !run.finished && !hasFailed(run)}
            connected={isConnected}
            doneLabel="Xe đã vào bãi"
          />

          {overrideResult && !matched && (
            <Banner
              tone="success"
              text={`Đã mở barrier và ghi nhận lượt gửi xe #${overrideResult.id}, biển số ${overrideResult.registeredPlate}`}
            />
          )}

          {matched?.session && (
            <div className="rounded-[18px] bg-success/10 px-4 py-3">
              <div className="mb-1 flex items-center gap-2 text-[15px] font-semibold text-success">
                <Icon name="check" size={17} strokeWidth={2.4} className="shrink-0" />
                Đã mở barrier và ghi nhận lượt gửi xe #{matched.session.id}
              </div>
              <ResultLine label="Biển số">
                <PlateTag plate={matched.session.entryPlate} size="sm" />
              </ResultLine>
              <ResultLine label="Chủ xe">
                {matched.cardOwner ? (matched.cardOwner.fullName ?? matched.cardOwner.email) : 'Khách vãng lai'}
              </ResultLine>
              <ResultLine label="Giờ vào">{formatDateTime(matched.session.entryTime)}</ResultLine>
            </div>
          )}
        </>
      ) : (
        <>
          <PlateInput
            id="gate-console-entry-plate"
            value={plate}
            onChange={handlePlateChange}
            onSubmit={() => plate.trim() && !draftMissing && setConfirmOpen(true)}
          />
          <PlateOwnerPreview plate={plate} guestText="Xe chưa đăng ký, sẽ ghi nhận là khách vãng lai." />
          <OverrideReasonFields idPrefix="gate-console-entry" draft={draft} onChange={setDraft} needIdentity={false} />

          {overrideError && !isAlreadyParked && <ErrorBanner text={overrideError} />}

          <Button
            type="button"
            id="gate-console-entry-submit-btn"
            size="lg"
            fullWidth
            isLoading={isSubmittingOverride}
            leftIcon={<Icon name="check" size={18} strokeWidth={2.2} />}
            disabled={plate.trim().length === 0 || !!draftMissing || isSubmittingOverride}
            onClick={() => setConfirmOpen(true)}
          >
            Xác nhận cho xe vào
          </Button>
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận cho xe vào"
        message={
          <>
            Mở barrier và ghi nhận lượt gửi xe với biển số <strong>{plate.trim()}</strong>, lý do{' '}
            <strong>{GATE_OVERRIDE_REASONS.find((r) => r.value === draft.reason)?.label ?? ''}</strong>? Lượt này
            được ghi vào nhật ký can thiệp kèm tên bạn.
          </>
        }
        confirmLabel="Xác nhận"
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />

      {prompt && (
        <PlateEntryDialog
          key={prompt.runId ?? 'scan'}
          direction="entry"
          prompt={prompt}
          image={currentEvent?.entryImage ?? null}
          isSubmitting={isSubmittingOverride}
          errorMessage={isAlreadyParked ? null : overrideError}
          onSubmit={(value, context) => submit(prompt.cardUid, value, context, dismiss)}
          onClose={dismiss}
        />
      )}

      <AlreadyParkedDialog notice={parkedNotice} onClose={() => setParkedNotice(null)} />
    </MonitorColumn>
  );
}

function resolveEntryBanner(
  latestEvent: GateEntryAttemptEvent | null,
  overrideAlert: ManualOverridePressedEvent | null
): BannerInfo | null {
  if (overrideAlert) {
    return {
      tone: 'danger',
      text: `Nút khẩn cấp tại cổng vào vừa được bấm (${overrideAlert.reason ?? 'không rõ lý do'}). Nhập biển số ở tab Thủ công để ghi nhận lượt gửi xe.`,
    };
  }

  if (!latestEvent) return null;

  switch (latestEvent.outcome) {
    case 'MATCHED':
      return null; // Thẻ kết quả bên dưới đã đủ thông tin
    case 'LOW_REPUTATION':
      return {
        tone: 'danger',
        text: `Chủ thẻ ${latestEvent.cardOwner?.fullName ?? ''} ở hạng uy tín Hạn chế, kiểm tra xe rồi xác nhận ở tab Thủ công.`,
      };
    case 'ACCOUNT_INVALID':
      return {
        tone: 'danger',
        text: 'Từ chối: tài khoản chủ xe đã bị khoá hoặc đã xoá, không cho xe vào.',
      };
    case 'LOT_FULL':
      return { tone: 'danger', text: 'Từ chối: bãi đã hết chỗ.' };
    case 'ALREADY_PARKED':
      return {
        tone: 'danger',
        text: `Từ chối: tài khoản đang có xe ${latestEvent.activeSession?.entryPlate ?? ''} trong bãi.`,
      };
    default:
      break;
  }

  if (latestEvent.requiresEmergency) {
    return {
      tone: 'danger',
      text: `Đã quét thẻ ${latestEvent.attemptCount} lần liên tiếp mà AI không nhận diện được biển số, cần bảo vệ xác nhận thủ công.`,
    };
  }

  const reason =
    latestEvent.outcome === 'PLATE_MISMATCH'
      ? 'biển số không khớp xe đã đăng ký'
      : 'chưa nhận diện được biển số';
  return {
    tone: 'warning',
    text: `Lần quét thứ ${latestEvent.attemptCount}/3: ${reason} - khách quẹt lại thẻ.`,
  };
}
