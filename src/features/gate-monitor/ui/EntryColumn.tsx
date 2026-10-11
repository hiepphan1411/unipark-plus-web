import { useEffect, useRef, useState } from 'react';
import { useVehicleOwnerLookup } from '../libs/use-vehicle-owner-lookup';
import { useManualCheckinOverride } from '../libs/use-manual-checkin-override';
import {
  ENTRY_STEPS,
  hasFailed,
  stepsForDisplay,
  type GateFlowRun,
} from '../libs/gate-flow-run';
import { Input } from '@shared/ui/Input';
import { Button } from '@shared/ui/Button';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { FlowProgress } from '@shared/ui/flow';
import { Icon } from '@shared/ui/layout';
import { Avatar } from '@shared/ui/Avatar';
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
  ImageSlot,
  ManualSection,
  ResultLine,
  type AlreadyParkedNotice,
  type BannerInfo,
} from './gate-console-parts';

// ============================================================
// Cột trái - vào bãi. Lượt quẹt thẻ chạy tự động hoàn toàn ở BE (thẻ -> xe đang gửi -> AI ->
// khớp xe -> mở phiên -> thông báo -> barrier), cột này chỉ vẽ tiến trình + kết quả. Bảo vệ
// chỉ can thiệp ở khu "Xử lý thủ công" khi AI thất bại 3 lần hoặc bấm nút khẩn cấp vật lý.
// ============================================================
export function EntryColumn({
  latestEvent,
  overrideAlert,
  run,
  isConnected,
}: {
  latestEvent: GateEntryAttemptEvent | null;
  overrideAlert: ManualOverridePressedEvent | null;
  run: GateFlowRun | null;
  isConnected: boolean;
}) {
  const [cardUid, setCardUid] = useState('');
  const [plate, setPlate] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [parkedNotice, setParkedNotice] = useState<AlreadyParkedNotice | null>(null);
  // runId của lượt đang chạy lúc sự kiện kết quả tới - lượt mới bắt đầu thì kết quả cũ hết hiệu lực
  const [eventRunId, setEventRunId] = useState<string | null>(null);
  const plateDirtyRef = useRef(false);

  const { result: ownerLookup, isLooking: isLookingOwner } = useVehicleOwnerLookup(plate);
  const {
    submitOverride,
    result: overrideResult,
    isLoading: isSubmittingOverride,
    errorMessage: overrideError,
    isAlreadyParked,
    reset: resetOverride,
  } = useManualCheckinOverride();

  const needsManual = !!latestEvent?.requiresEmergency || !!overrideAlert;

  // Đồng bộ ô nhập theo sự kiện realtime: thẻ MỚI (khác lượt đang xem) thì nạp lại cả 2 ô; vẫn
  // cùng 1 thẻ (AI thất bại liên tiếp) thì chỉ cập nhật biển số khi bảo vệ chưa tự gõ gì.
  useEffect(() => {
    if (!latestEvent) return;
    setEventRunId(run?.runId ?? null);
    const isNewCard = (latestEvent.cardUid ?? '') !== cardUid;
    if (isNewCard) {
      setCardUid(latestEvent.cardUid ?? '');
      setPlate(latestEvent.detectedPlate ?? '');
      plateDirtyRef.current = false;
      resetOverride();
    } else if (!plateDirtyRef.current && latestEvent.detectedPlate) {
      setPlate(latestEvent.detectedPlate);
    }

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
    if (needsManual) setManualOpen(true);
  }, [needsManual]);

  const handlePlateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    plateDirtyRef.current = true;
    setPlate(e.target.value);
    resetOverride();
  };

  const handleCardUidChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCardUid(e.target.value);
    resetOverride();
  };

  const handleConfirm = () => {
    submitOverride(
      { cardUid: cardUid.trim(), plate: plate.trim() },
      {
        onSuccess: () => setConfirmOpen(false),
        onError: () => setConfirmOpen(false),
      }
    );
  };

  useEffect(() => {
    if (isAlreadyParked && overrideError) {
      setParkedNotice({ ownerName: null, message: overrideError });
    }
  }, [isAlreadyParked, overrideError]);

  const currentEvent = latestEvent && eventRunId === (run?.runId ?? null) ? latestEvent : null;
  const banner = resolveEntryBanner(currentEvent, overrideAlert, run !== null);
  const matched = currentEvent?.outcome === 'MATCHED' && currentEvent.session ? currentEvent : null;

  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-card bg-surface p-5 shadow-card">
      <h3 className="text-[20px] font-bold tracking-[-.025em] text-main">Vào bãi</h3>

      <ImageSlot
        label="Ảnh xe vào"
        src={currentEvent?.entryImage ?? null}
        emptyText={run ? 'Lượt này chưa có ảnh' : 'Chưa có lượt quét'}
        icon="scan"
      />

      {banner && <Banner {...banner} />}

      <FlowProgress
        compact
        title="Quy trình vào bãi"
        defs={ENTRY_STEPS}
        steps={stepsForDisplay(run, ENTRY_STEPS)}
        isRunning={!!run && !run.finished && !hasFailed(run)}
        connected={isConnected}
        doneLabel="Xe đã vào bãi"
      />

      {matched?.session && (
        <div className="rounded-[20px] bg-success/10 px-4 py-3.5">
          <div className="mb-1 flex items-center gap-2 text-[15px] font-semibold text-success">
            <Icon name="check" size={17} strokeWidth={2.4} className="shrink-0" />
            Đã mở phiên gửi xe #{matched.session.id}
          </div>
          <ResultLine label="Biển số">
            <PlateTag plate={matched.session.entryPlate} size="sm" />
          </ResultLine>
          {matched.cardOwner && (
            <ResultLine label="Chủ xe">
              {matched.cardOwner.fullName ?? matched.cardOwner.email}
            </ResultLine>
          )}
          <ResultLine label="Giờ vào">{formatDateTime(matched.session.entryTime)}</ResultLine>
          <ResultLine label="Phí">Tính lúc ra, chưa trừ tiền</ResultLine>
        </div>
      )}

      <ManualSection
        open={manualOpen}
        needsAttention={needsManual}
        onToggle={() => setManualOpen((value) => !value)}
        hint="Khi AI thất bại 3 lần hoặc đã bấm nút khẩn cấp tại cổng"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            id="gate-console-entry-card-uid"
            label="UID thẻ RFID"
            placeholder="Vd: A1B2C3D4"
            value={cardUid}
            onChange={handleCardUidChange}
          />
          <Input
            id="gate-console-entry-plate"
            label="Biển số (bảo vệ xác nhận)"
            placeholder="Vd: 51H-123.45"
            value={plate}
            onChange={handlePlateChange}
          />
        </div>

        <div className="rounded-[16px] bg-surface px-4 py-3">
          <p className="mb-1 text-[13px] font-medium text-muted">Chủ xe đã đăng ký biển số này</p>
          {plate.trim().length === 0 && (
            <p className="text-[14px] text-muted">Nhập biển số để tra cứu.</p>
          )}
          {plate.trim().length > 0 && isLookingOwner && (
            <p className="text-[14px] text-muted">Đang tra cứu…</p>
          )}
          {plate.trim().length > 0 && !isLookingOwner && ownerLookup && !ownerLookup.exists && (
            <p className="text-[14px] text-muted">Chưa có xe nào đăng ký biển số này.</p>
          )}
          {plate.trim().length > 0 &&
            !isLookingOwner &&
            ownerLookup?.exists &&
            !ownerLookup.owner && (
              <p className="text-[14px] text-warning">Xe đã đăng ký nhưng chủ xe không còn hiệu lực.</p>
            )}
          {ownerLookup?.owner && (
            <div className="flex items-center gap-3 pt-1">
              <Avatar name={ownerLookup.owner.fullName ?? ownerLookup.owner.email} size={36} />
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-medium text-main">
                  {ownerLookup.owner.fullName ?? ownerLookup.owner.email}
                </span>
                <span className="block truncate text-[13px] text-muted">
                  {ownerLookup.owner.email}
                  {ownerLookup.owner.phoneNumber ? `, ${ownerLookup.owner.phoneNumber}` : ''}
                </span>
              </span>
            </div>
          )}
        </div>

        {overrideError && !isAlreadyParked && <ErrorBanner text={overrideError} />}

        {overrideResult && (
          <Banner
            tone="success"
            text={`Đã mở barrier và ghi nhận lượt gửi xe #${overrideResult.id}, biển số ${overrideResult.registeredPlate}`}
          />
        )}

        <Button
          type="button"
          id="gate-console-entry-submit-btn"
          size="lg"
          fullWidth
          leftIcon={<Icon name="check" size={18} strokeWidth={2.2} />}
          disabled={cardUid.trim().length === 0 || plate.trim().length === 0}
          onClick={() => setConfirmOpen(true)}
        >
          Xác nhận cho xe vào
        </Button>
      </ManualSection>

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận cho xe vào"
        message={
          <>
            Mở barrier và ghi nhận lượt gửi xe với biển số <strong>{plate.trim()}</strong> cho
            thẻ <strong>{cardUid.trim()}</strong>?
          </>
        }
        confirmLabel="Xác nhận"
        isConfirming={isSubmittingOverride}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />

      <AlreadyParkedDialog notice={parkedNotice} onClose={() => setParkedNotice(null)} />
    </div>
  );
}

function resolveEntryBanner(
  latestEvent: GateEntryAttemptEvent | null,
  overrideAlert: ManualOverridePressedEvent | null,
  hasRun: boolean
): BannerInfo | null {
  if (overrideAlert) {
    return {
      tone: 'danger',
      text: `Nút khẩn cấp tại cổng vào vừa được bấm (${overrideAlert.reason ?? 'không rõ lý do'}). Nhập UID thẻ và biển số ở khu "Xử lý thủ công" để ghi nhận lượt gửi xe.`,
    };
  }

  if (!latestEvent) {
    // Đang có lượt chạy thì tiến trình bên dưới đã nói đủ (kể cả lý do dừng)
    return hasRun
      ? null
      : { tone: 'muted', text: 'Chưa có lượt quét thẻ nào - quẹt thẻ là hệ thống tự xử lý.' };
  }

  switch (latestEvent.outcome) {
    case 'MATCHED':
      return null; // Thẻ kết quả bên dưới đã đủ thông tin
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
