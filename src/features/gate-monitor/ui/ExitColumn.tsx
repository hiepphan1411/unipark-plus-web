import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { useManualCheckoutOverride } from '../libs/use-manual-checkout-override';
import {
  EXIT_STEPS,
  hasFailed,
  stepsForDisplay,
  type GateFlowRun,
} from '../libs/gate-flow-run';
import { Input } from '@shared/ui/Input';
import { Button } from '@shared/ui/Button';
import { FlowProgress } from '@shared/ui/flow';
import { Icon } from '@shared/ui/layout';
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
  ErrorBanner,
  ImageSlot,
  ManualSection,
  ResultLine,
  type BannerInfo,
} from './gate-console-parts';

const PAYMENT_METHOD_INFO: Record<
  CheckoutPaymentMethod,
  { title: string; tone: 'success' | 'info' | 'warning' }
> = {
  ACTIVE_PACKAGE: { title: 'Đang có gói hiệu lực - miễn phí', tone: 'success' },
  WALLET_DEDUCTED: { title: 'Đã trừ ví UniPark+', tone: 'info' },
  WALLET_DEBT: { title: 'Ví không đủ - đã ghi nợ, xe được rời bãi', tone: 'warning' },
  SEPAY_PENDING: { title: 'Đang chờ khách chuyển khoản qua SePay…', tone: 'warning' },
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

// ============================================================
// Cột phải - ra bãi. Quẹt thẻ là BE tự chạy đủ quy trình (thẻ -> phiên -> AI -> khớp biển lúc
// vào -> tính phí -> gói tháng -> thanh toán -> đóng phiên -> uy tín -> thông báo -> barrier);
// cột này vẽ tiến trình và tự hiện kết quả, không cần bảo vệ bấm gì. Khu "Xử lý thủ công" chỉ
// dùng khi AI thất bại 3 lần, bấm nút khẩn cấp, hoặc khách vãng lai không có thẻ.
// ============================================================
export function ExitColumn({
  latestEvent,
  overrideAlert,
  paymentConfirmedEvent,
  run,
  isConnected,
}: {
  latestEvent: GateExitAttemptEvent | null;
  overrideAlert: ManualOverridePressedEvent | null;
  paymentConfirmedEvent: CheckoutPaymentConfirmedEvent | null;
  run: GateFlowRun | null;
  isConnected: boolean;
}) {
  const [cardUid, setCardUid] = useState('');
  const [plate, setPlate] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [checkout, setCheckout] = useState<CheckoutView | null>(null);
  const [checkoutRunId, setCheckoutRunId] = useState<string | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [eventRunId, setEventRunId] = useState<string | null>(null);
  const plateDirtyRef = useRef(false);
  // Lượt mới nhất cho callback của mutation (closure lúc bấm nút đã cũ khi response về)
  const runRef = useRef(run);
  const { submitCheckout, isLoading, errorMessage, reset } = useManualCheckoutOverride();

  const needsManual = !!latestEvent?.requiresEmergency || !!overrideAlert;

  useEffect(() => {
    if (!latestEvent) return;
    setEventRunId(run?.runId ?? null);
    const isNewCard = (latestEvent.cardUid ?? '') !== cardUid;
    if (isNewCard) {
      setCardUid(latestEvent.cardUid ?? '');
      setPlate(latestEvent.detectedPlate ?? '');
      plateDirtyRef.current = false;
      reset();
    } else if (!plateDirtyRef.current && latestEvent.detectedPlate) {
      setPlate(latestEvent.detectedPlate);
    }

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
    if (needsManual) setManualOpen(true);
  }, [needsManual]);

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

  const handlePlateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    plateDirtyRef.current = true;
    setPlate(e.target.value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plate.trim()) return;
    submitCheckout(
      { plate: plate.trim(), cardUid: cardUid.trim() || undefined },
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
          setManualOpen(false);
        },
      }
    );
  };

  const handleClearManual = () => {
    setCardUid('');
    setPlate('');
    plateDirtyRef.current = false;
    reset();
  };

  // Lượt quẹt mới đã bắt đầu thì kết quả/ảnh/banner của lượt trước hết hiệu lực
  const currentEvent = latestEvent && eventRunId === (run?.runId ?? null) ? latestEvent : null;
  const showCheckout = checkout && checkoutRunId === (run?.runId ?? null) ? checkout : null;
  const banner = resolveExitBanner(currentEvent, overrideAlert, run !== null);

  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-card bg-surface p-5 shadow-card">
      <h3 className="text-[20px] font-bold tracking-[-.025em] text-main">Ra bãi</h3>

      <ImageSlot
        label="Ảnh xe ra"
        src={currentEvent?.exitImage ?? null}
        emptyText={run ? 'Lượt này chưa có ảnh' : 'Chưa có lượt quét'}
        icon="car"
      />

      {banner && <Banner {...banner} />}

      <FlowProgress
        compact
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

      <ManualSection
        open={manualOpen}
        needsAttention={needsManual}
        onToggle={() => setManualOpen((value) => !value)}
        hint="Khi AI thất bại 3 lần, bấm nút khẩn cấp, hoặc khách không có thẻ"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              id="gate-console-exit-card-uid"
              label="UID thẻ RFID (nếu có)"
              placeholder="Vd: A1B2C3D4"
              value={cardUid}
              onChange={(e) => setCardUid(e.target.value)}
            />
            <Input
              id="manual-checkout-plate"
              label="Biển số (bảo vệ xác nhận)"
              placeholder="Vd: 51H-123.45"
              value={plate}
              onChange={handlePlateChange}
            />
          </div>

          {errorMessage && <ErrorBanner text={errorMessage} />}

          <div className="flex flex-wrap gap-2.5">
            <Button
              type="submit"
              id="manual-checkout-submit-btn"
              size="lg"
              className="flex-1"
              isLoading={isLoading}
              disabled={!plate.trim() || isLoading}
            >
              Xác nhận check-out
            </Button>
            {(cardUid || plate) && (
              <Button type="button" size="lg" variant="neutral" onClick={handleClearManual}>
                Xoá ô nhập
              </Button>
            )}
          </div>
        </form>
      </ManualSection>
    </div>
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
            ? 'Đã thanh toán qua SePay - xe có thể rời bãi'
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
              <span className="text-danger">
                Trừ {Math.abs(penalty.points)} điểm ({penalty.pointsBefore} → {penalty.pointsAfter})
              </span>
            ) : (
              <span className="text-success">Không trừ điểm</span>
            )}
          </ResultLine>
        )}
        {notifyMessage && <ResultLine label="Thông báo">{notifyMessage}</ResultLine>}
      </div>

      {isAwaitingSepay && view.qrCode && (
        <div className="flex flex-col items-center gap-2.5 rounded-[18px] bg-surface p-4">
          {/* Khung trắng cố định: camera/app ngân hàng chỉ đọc chắc mã đen trên nền sáng */}
          <span className="rounded-[18px] bg-white p-3">
            <img src={view.qrCode} alt="QR chuyển khoản SePay" className="h-52 w-52 object-contain" />
          </span>
          <span className="text-[13px] text-muted">
            Mã tham chiếu: <strong className="font-mono text-main">{view.referenceCode}</strong>
          </span>
          <span className="flex items-center gap-1.5 text-[13px] text-muted">
            <span className="h-2 w-2 animate-status-pulse rounded-full bg-warning" />
            Đang chờ khách chuyển khoản, nhận đủ tiền là barrier tự mở
          </span>
        </div>
      )}
    </div>
  );
}

function resolveExitBanner(
  latestEvent: GateExitAttemptEvent | null,
  overrideAlert: ManualOverridePressedEvent | null,
  hasRun: boolean
): BannerInfo | null {
  if (overrideAlert) {
    return {
      tone: 'danger',
      text: `Nút khẩn cấp tại cổng ra vừa được bấm (${overrideAlert.reason ?? 'không rõ lý do'}). Nhập biển số ở khu "Xử lý thủ công" để tính phí và đóng phiên.`,
    };
  }

  if (!latestEvent) {
    return hasRun
      ? null
      : { tone: 'muted', text: 'Chưa có lượt quét thẻ nào - quẹt thẻ là hệ thống tự xử lý.' };
  }

  if (latestEvent.outcome === 'MATCHED') return null; // Thẻ kết quả bên dưới đã đủ thông tin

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
