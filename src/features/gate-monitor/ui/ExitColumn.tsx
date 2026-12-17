import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { useManualCheckoutOverride } from '../libs/use-manual-checkout-override';
import { matchPlates } from '../libs/plate-format';
import { useParkedPlates, usePlatePrompt } from '../libs/use-plate-prompt';
import {
  EXIT_STEPS,
  hasFailed,
  stepsForDisplay,
  type GateFlowRun,
  type GateMode,
} from '../libs/gate-flow-run';
import { Button } from '@shared/ui/Button';
import { FlowStrip } from '@shared/ui/flow';
import { Icon } from '@shared/ui/layout';
import { MonitorColumn } from '@shared/ui/MonitorColumn';
import { PlateTag } from '@shared/ui/PlateTag';
import { formatMoney } from '@shared/utils/format.utils';
import type {
  GateExitAttemptEvent,
  GateExitAttemptSessionInfo,
  ManualOverridePressedEvent,
} from '@shared/models/gate-monitor.model';
import type {
  CheckoutPaymentConfirmedEvent,
  CheckoutPaymentMethod,
  ManualCheckoutOverrideResponseDto,
} from '@shared/models/parking-session.model';
import {
  Banner,
  GateColumnAside,
  ErrorBanner,
  ImageSlot,
  ResultLine,
  type BannerInfo,
} from './gate-console-parts';
import { GuestPaymentPanel } from './GuestPaymentPanel';
import { PlateEntryDialog } from './PlateEntryDialog';
import { OverrideReasonFields } from './OverrideReasonFields';
import { missingOverrideField, toOverrideContext, useOverrideDraft } from '../libs/use-override-draft';
import { useVehicleOwnerLookup } from '../libs/use-vehicle-owner-lookup';
import type { GateOverrideContext } from '@shared/models/gate-audit.model';
import { PlateInput, PlateOwnerPreview } from './PlateInput';

const PAYMENT_METHOD_INFO: Record<
  CheckoutPaymentMethod,
  { title: string; tone: 'success' | 'info' | 'warning' }
> = {
  ACTIVE_PACKAGE: { title: 'Đang có gói hiệu lực - miễn phí', tone: 'success' },
  WALLET_DEDUCTED: { title: 'Đã trừ ví UniPark+', tone: 'info' },
  WALLET_DEBT: { title: 'Ví không đủ - đã ghi nợ, xe được rời bãi', tone: 'warning' },
  SEPAY_PENDING: { title: 'Đang chờ khách thanh toán', tone: 'warning' },
};

/**
 * Kết quả 1 lượt ra bãi - gộp 2 nguồn: sự kiện 'gate:exit-attempt' (quẹt thẻ, đủ chi tiết phí/gói/
 * uy tín) và response của xác nhận tay (khách vãng lai không quẹt thẻ thì không có sự kiện).
 */
type CheckoutView = Omit<GateExitAttemptSessionInfo, 'id'> & { sessionId: string | number };

function fromEvent(session: GateExitAttemptSessionInfo): CheckoutView {
  const { id, ...rest } = session;
  return { ...rest, sessionId: id };
}

function fromResponse(response: ManualCheckoutOverrideResponseDto): CheckoutView {
  return {
    sessionId: response.id,
    exitPlate: response.exitPlate ?? response.entryPlate,
    exitTime: response.exitTime ?? new Date().toISOString(),
    entryTime: response.entryTime,
    feeToBePaid: response.feeToBePaid,
    paymentMethod: response.paymentMethod,
    durationMinutes: response.durationMinutes ?? undefined,
    qrCode: response.qrCode,
    referenceCode: response.referenceCode,
    coveredByPackage: response.coveredByPackage,
    charge: response.charge,
    reputationDiscount: response.reputationDiscount ?? undefined,
  };
}

function formatParkingDuration(view: CheckoutView): string | null {
  const totalMinutes =
    view.durationMinutes ??
    (view.entryTime
      ? Math.max(
          0,
          Math.round((new Date(view.exitTime).getTime() - new Date(view.entryTime).getTime()) / 60_000)
        )
      : null);
  if (totalMinutes === null) return null;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}p`;
  if (minutes === 0) return `${hours}g`;
  return `${hours}g${minutes}p`;
}

function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function ExitColumn({
  latestEvent,
  overrideAlert,
  paymentConfirmedEvent,
  run,
  isConnected,
  focus,
  onWalkIn,
  walkInStarting,
}: {
  latestEvent: GateExitAttemptEvent | null;
  overrideAlert: ManualOverridePressedEvent | null;
  paymentConfirmedEvent: CheckoutPaymentConfirmedEvent | null;
  run: GateFlowRun | null;
  isConnected: boolean;
  focus: boolean;
  onWalkIn: () => void;
  walkInStarting: boolean;
}) {
  const [mode, setMode] = useState<GateMode>('auto');
  const [plate, setPlate] = useState('');
  const [checkout, setCheckout] = useState<CheckoutView | null>(null);
  const [checkoutRunId, setCheckoutRunId] = useState<string | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [eventRunId, setEventRunId] = useState<string | null>(null);
  const plateDirtyRef = useRef(false);
  const { draft, setDraft, reset: resetDraft } = useOverrideDraft();
  // Lượt mới nhất cho callback của mutation (closure lúc bấm nút đã cũ khi response về)
  const runRef = useRef(run);
  const { submitCheckout, isLoading, errorMessage, reset } = useManualCheckoutOverride();
  const { prompt, dismiss } = usePlatePrompt(latestEvent, run, isLoading);
  const { plates: parkedPlates, isLoaded: isParkedLoaded } = useParkedPlates(mode === 'manual');

  useEffect(() => {
    if (!latestEvent) return;
    setEventRunId(run?.runId ?? null);
    if (!isLoading) reset();
    if (!plateDirtyRef.current && latestEvent.detectedPlate) setPlate(latestEvent.detectedPlate);

    if (latestEvent.outcome === 'MATCHED' && latestEvent.session) {
      setCheckout(fromEvent(latestEvent.session));
      setCheckoutRunId(run?.runId ?? null);
      setPaymentConfirmed(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestEvent]);

  useEffect(() => {
    runRef.current = run;
  }, [run]);

  useEffect(() => {
    if (overrideAlert) setMode('manual');
  }, [overrideAlert]);

  useEffect(() => {
    const outcome = latestEvent?.outcome;
    if (outcome !== 'LOW_REPUTATION' && outcome !== 'ACCOUNT_INVALID') return;
    setMode('manual');
    resetDraft(outcome === 'LOW_REPUTATION' ? 'RESTRICTED_ACCOUNT' : null);
  }, [latestEvent, resetDraft]);

  // Khớp sự kiện WebSocket thanh toán với đúng lượt checkout đang hiển thị theo referenceCode -
  // tránh nhận nhầm xác nhận của 1 lượt checkout SePay khác đang diễn ra song song.
  useEffect(() => {
    if (
      paymentConfirmedEvent &&
      checkout?.paymentMethod === 'SEPAY_PENDING' &&
      paymentConfirmedEvent.referenceCode === checkout.referenceCode
    ) {
      setPaymentConfirmed(true);
    }
  }, [paymentConfirmedEvent, checkout]);

  const handlePlateChange = (value: string) => {
    plateDirtyRef.current = true;
    setPlate(value);
    reset();
  };

  const submit = (
    plateText: string,
    override: GateOverrideContext,
    context?: { cardUid?: string; exitScanId?: string },
    onDone?: () => void
  ) => {
    submitCheckout(
      { plate: plateText, ...override, ...context },
      {
        onSuccess: (response) => {
          // Có quẹt thẻ thì sự kiện socket (đủ chi tiết hơn) thường tới trước - giữ bản đó
          setCheckout((current) =>
            current && String(current.sessionId) === String(response.id)
              ? current
              : fromResponse(response)
          );
          setCheckoutRunId(runRef.current?.runId ?? null);
          setPaymentConfirmed(false);
          setPlate('');
          plateDirtyRef.current = false;
          resetDraft();
          setMode('auto');
          onDone?.();
        },
      }
    );
  };

  // Tab thủ công không có thẻ đi kèm: xe đã đăng ký thì phải đối chiếu giấy tờ của người lấy xe
  const { result: plateOwner } = useVehicleOwnerLookup(mode === 'manual' ? plate : '');
  const needIdentity = !!plateOwner?.owner;
  const draftMissing = missingOverrideField(draft, needIdentity);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (plate.trim() && !draftMissing && !isLoading) submit(plate.trim(), toOverrideContext(draft, needIdentity));
  };

  // Lượt quẹt mới đã bắt đầu thì kết quả/ảnh/banner của lượt trước hết hiệu lực
  const currentEvent = latestEvent && eventRunId === (run?.runId ?? null) ? latestEvent : null;
  const showCheckout = checkout && checkoutRunId === (run?.runId ?? null) ? checkout : null;
  const banner = resolveExitBanner(currentEvent, overrideAlert);
  const trimmed = plate.trim();
  const suggestions = trimmed ? matchPlates(parkedPlates, trimmed) : [];
  // Đang gõ dở thì vẫn còn gợi ý khớp - chỉ cảnh báo khi không còn xe nào khớp
  const notInLot = isParkedLoaded && trimmed.length > 0 && suggestions.length === 0;

  return (
    <MonitorColumn
      title="Ra bãi"
      focus={focus}
      compact={mode === 'manual'}
      aside={
        <GateColumnAside mode={mode} onModeChange={setMode} onWalkIn={onWalkIn} walkInStarting={walkInStarting} />
      }
      media={
        <ImageSlot
          label="Ảnh xe ra"
          src={currentEvent?.exitImage ?? null}
          plate={showCheckout?.exitPlate ?? currentEvent?.detectedPlate}
          emptyText={run ? 'Lượt này chưa có ảnh' : 'Chưa có lượt quét'}
          icon="car"
        />
      }
    >
      {banner && <Banner {...banner} />}

      {mode === 'auto' ? (
        <>
          <FlowStrip
            title="Quy trình ra bãi"
            defs={EXIT_STEPS}
            steps={stepsForDisplay(run, EXIT_STEPS)}
            isRunning={!!run && !run.finished && !hasFailed(run)}
            connected={isConnected}
            doneLabel="Xe đã rời bãi"
          />

          {showCheckout && (
            <CheckoutResultCard
              view={showCheckout}
              paymentConfirmed={paymentConfirmed}
              notifyMessage={run?.steps.NOTIFY?.message ?? null}
            />
          )}
        </>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <PlateInput
            id="manual-checkout-plate"
            value={plate}
            onChange={handlePlateChange}
            onSubmit={handleSubmit}
            suggestions={suggestions}
            suggestionLabel="Xe đang trong bãi"
          />
          {notInLot ? (
            <p className="px-1 text-[13px] font-medium text-warning">Biển số này không có trong bãi.</p>
          ) : (
            <PlateOwnerPreview plate={trimmed} guestText="Xe chưa đăng ký." />
          )}
          <OverrideReasonFields
            idPrefix="manual-checkout"
            draft={draft}
            onChange={setDraft}
            needIdentity={needIdentity}
          />

          {errorMessage && <ErrorBanner text={errorMessage} />}

          <Button
            type="submit"
            id="manual-checkout-submit-btn"
            size="lg"
            fullWidth
            isLoading={isLoading}
            leftIcon={<Icon name="check" size={18} strokeWidth={2.2} />}
            disabled={!trimmed || !!draftMissing || isLoading}
          >
            Xác nhận cho xe ra
          </Button>
        </form>
      )}

      {prompt && (
        <PlateEntryDialog
          key={prompt.runId ?? 'scan'}
          direction="exit"
          prompt={prompt}
          image={currentEvent?.exitImage ?? null}
          isSubmitting={isLoading}
          errorMessage={errorMessage}
          onSubmit={(value, override) =>
            submit(value, override, { cardUid: prompt.cardUid ?? undefined, exitScanId: prompt.exitScanId }, dismiss)
          }
          onClose={dismiss}
        />
      )}
    </MonitorColumn>
  );
}

function CheckoutResultCard({
  view,
  paymentConfirmed,
  notifyMessage,
}: {
  view: CheckoutView;
  paymentConfirmed: boolean;
  notifyMessage: string | null;
}) {
  const isAwaitingSepay = view.paymentMethod === 'SEPAY_PENDING' && !paymentConfirmed;
  const methodInfo = PAYMENT_METHOD_INFO[view.paymentMethod];
  const tone = isAwaitingSepay ? 'warning' : paymentConfirmed ? 'success' : methodInfo.tone;
  const duration = formatParkingDuration(view);
  const penalty = view.reputationPenalty;

  return (
    <div
      className={clsx(
        'flex flex-col gap-2 rounded-[20px] px-4 py-3.5',
        tone === 'success' && 'bg-success/10',
        tone === 'info' && 'bg-info/10',
        tone === 'warning' && 'bg-warning/10'
      )}
    >
      <div
        className={clsx(
          'flex items-center gap-2 text-[15px] font-semibold',
          tone === 'success' && 'text-success',
          tone === 'info' && 'text-info',
          tone === 'warning' && 'text-warning'
        )}
      >
        <Icon
          name={isAwaitingSepay ? 'clock' : 'check'}
          size={17}
          strokeWidth={2.4}
          className="shrink-0"
        />
        <span>
          {view.paymentMethod === 'SEPAY_PENDING' && paymentConfirmed
            ? 'Đã thanh toán - xe có thể rời bãi'
            : methodInfo.title}
        </span>
        <span className="ml-auto text-[13px] font-medium text-muted tabular-nums">Phiên #{view.sessionId}</span>
      </div>

      <div className="flex flex-col divide-y divide-subtle">
        <ResultLine label="Biển số">
          <PlateTag plate={view.exitPlate} size="sm" />
        </ResultLine>
        {duration && (
          <ResultLine label="Thời gian gửi">
            <strong className="text-main">{duration}</strong>
            {view.entryTime && (
              <span className="text-muted">
                {' '}
                ({formatClock(view.entryTime)} → {formatClock(view.exitTime)})
              </span>
            )}
          </ResultLine>
        )}
        {view.charge && (
          <ResultLine label="Phí lượt">
            {view.coveredByPackage ? (
              <>
                <span className="text-muted line-through">{formatMoney(view.charge.baseFee)}</span>{' '}
                <span className="text-success">miễn nhờ gói tháng</span>
              </>
            ) : (
              formatMoney(view.charge.baseFee)
            )}
          </ResultLine>
        )}
        {!!view.reputationDiscount && (
          <ResultLine label="Giảm nhờ uy tín">
            <span className="text-success">-{formatMoney(view.reputationDiscount)}</span>
          </ResultLine>
        )}
        {view.charge?.isOvernight && (
          <ResultLine label="Phạt qua đêm">
            <span className="text-warning">{formatMoney(view.charge.overnightPenalty)}</span>
          </ResultLine>
        )}
        <ResultLine label="Tổng thu">
          <strong className="text-[17px] text-main tabular-nums">{formatMoney(view.feeToBePaid)}</strong>
        </ResultLine>
        {view.reputationPenalty !== undefined && (
          <ResultLine label="Điểm uy tín">
            {penalty ? (
              <span className={penalty.points < 0 ? 'text-danger' : 'text-success'}>
                {penalty.points < 0 ? 'Trừ' : 'Cộng'} {Math.abs(penalty.points)} điểm ({penalty.pointsBefore} →{' '}
                {penalty.pointsAfter})
              </span>
            ) : (
              <span className="text-muted">Không đổi</span>
            )}
          </ResultLine>
        )}
        {notifyMessage && <ResultLine label="Thông báo">{notifyMessage}</ResultLine>}
      </div>

      {isAwaitingSepay && (
        <GuestPaymentPanel
          sessionId={view.sessionId}
          plate={view.exitPlate}
          amount={view.feeToBePaid}
          qrCode={view.qrCode}
          referenceCode={view.referenceCode}
        />
      )}
    </div>
  );
}

function resolveExitBanner(
  latestEvent: GateExitAttemptEvent | null,
  overrideAlert: ManualOverridePressedEvent | null
): BannerInfo | null {
  if (overrideAlert) {
    return {
      tone: 'danger',
      text: `Nút khẩn cấp tại cổng ra vừa được bấm (${overrideAlert.reason ?? 'không rõ lý do'}). Nhập biển số ở tab Thủ công để tính phí và đóng phiên.`,
    };
  }

  if (!latestEvent) return null;

  if (latestEvent.outcome === 'MATCHED') return null; // Thẻ kết quả bên dưới đã đủ thông tin

  if (latestEvent.outcome === 'VEHICLE_HELD') {
    return {
      tone: 'danger',
      text: `Xe ${latestEvent.detectedPlate ?? ''} đang có báo mất ${latestEvent.lostReportCode ?? ''}. Cổng đã giữ xe, giữ người lấy xe lại và đối chiếu giấy tờ, mở hồ sơ ở màn Báo mất xe.`,
    };
  }

  if (latestEvent.outcome === 'LOW_REPUTATION') {
    return {
      tone: 'danger',
      text: `Chủ thẻ ${latestEvent.cardOwner?.fullName ?? ''} ở hạng uy tín Hạn chế, kiểm tra xe rồi xác nhận ở tab Thủ công.`,
    };
  }

  if (latestEvent.outcome === 'ACCOUNT_INVALID') {
    return {
      tone: 'danger',
      text: 'Tài khoản chủ thẻ đã bị khoá hoặc đã xoá, kiểm tra xe rồi cho ra ở tab Thủ công.',
    };
  }

  if (latestEvent.outcome === 'SESSION_NOT_FOUND') {
    return {
      tone: 'danger',
      text: `Không có phiên đang gửi nào khớp biển ${latestEvent.detectedPlate ?? ''}, kiểm tra lại xe hoặc xử lý thủ công.`,
    };
  }

  if (latestEvent.requiresEmergency) {
    return {
      tone: 'danger',
      text: `Đã quét thẻ ${latestEvent.attemptCount} lần liên tiếp mà AI không xác nhận được đúng xe, cần bảo vệ xác nhận thủ công.`,
    };
  }

  const reason =
    latestEvent.outcome === 'PLATE_MISMATCH'
      ? 'biển số không khớp xe đang gửi trong phiên'
      : 'chưa nhận diện được biển số';
  return {
    tone: 'warning',
    text: `Lần quét thứ ${latestEvent.attemptCount}/3: ${reason} - khách quẹt lại thẻ.`,
  };
}
