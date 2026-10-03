import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { useGateConsoleSocket } from "../libs/use-gate-console-socket";
import { useGates } from "../libs/use-gates";
import { useVehicleOwnerLookup } from "../libs/use-vehicle-owner-lookup";
import { useManualCheckinOverride } from "../libs/use-manual-checkin-override";
import { useManualCheckoutOverride } from "../libs/use-manual-checkout-override";
import { Input } from "@shared/ui/Input";
import { Button } from "@shared/ui/Button";
import { Icon, Panel } from "@shared/ui/layout";
import { ConfirmDialog } from "@shared/ui/ConfirmDialog";
import type {
  GateEntryAttemptEvent,
  GateExitAttemptEvent,
} from "@shared/models/gate-monitor.model";
import type {
  CheckoutCharge,
  CheckoutPaymentMethod,
  ManualCheckoutOverrideResponseDto,
} from "@shared/models/parking-session.model";

// ============================================================
// GateConsolePage - màn hình gộp checkin + checkout của 1 gate (cặp camera vào/ra), thay thế
// 3 trang cũ "Vào bãi" + "Ra bãi" + "Giám sát cổng". Chia 2 cột trái/phải:
// - Trái (checkin): map WS gate:entry-attempt + POST checkin/manual-override.
// - Phải (checkout): map WS gate:exit-attempt + POST checkout/manual-override (kèm cardUid).
// Cả 2 cột dùng chung 1 kết nối WebSocket (useGateConsoleSocket) và cùng pattern "ảnh AI trả
// về + ô biển số có thể sửa + nút submit ghi nhận parking-session".
// ============================================================
const PAYMENT_METHOD_INFO: Record<
  CheckoutPaymentMethod,
  { title: string; tone: "success" | "info" | "warning" }
> = {
  ACTIVE_PACKAGE: { title: "Đang có gói hiệu lực - miễn phí", tone: "success" },
  WALLET_DEDUCTED: { title: "Đã trừ ví UniPark+", tone: "info" },
  WALLET_DEBT: {
    title: "Ví không đủ - đã ghi nợ, xe được rời bãi",
    tone: "warning",
  },
  SEPAY_PENDING: {
    title: "Đang chờ khách chuyển khoản qua SePay…",
    tone: "warning",
  },
};

type CheckoutDisplayResult = Pick<
  ManualCheckoutOverrideResponseDto,
  | "id"
  | "entryTime"
  | "exitTime"
  | "exitPlate"
  | "feeToBePaid"
  | "paymentMethod"
  | "durationMinutes"
  | "qrCode"
  | "referenceCode"
> & {
  coveredByPackage?: boolean;
  charge?: CheckoutCharge;
};

function computeDurationMinutes(entryTime: string, exitTime: string): number {
  const diffMs = new Date(exitTime).getTime() - new Date(entryTime).getTime();
  return Math.max(0, Math.round(diffMs / 60_000));
}

function formatParkingDuration(
  entryTime: string,
  exitTime: string,
  durationMinutes?: number | null,
): string {
  const totalMinutes =
    durationMinutes ?? computeDurationMinutes(entryTime, exitTime);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}p`;
  if (minutes === 0) return `${hours}g`;
  return `${hours}g${minutes}p`;
}

function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function formatMoney(amount: number): string {
  return `${amount.toLocaleString("vi-VN")} đ`;
}

export function GateConsolePage() {
  const {
    latestEntryEvent,
    latestExitEvent,
    paymentConfirmedEvent,
    isConnected,
    resetConsoleState,
  } = useGateConsoleSocket();
  const { gates } = useGates();
  const gate = gates[0] ?? null;
  const [refreshSeq, setRefreshSeq] = useState(0);

  const handleRefresh = () => {
    resetConsoleState();
    setRefreshSeq((value) => value + 1);
  };

  return (
    <div className="flex flex-col gap-5">
      <Panel
        aside={
          <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <span
              className={clsx(
                "h-2 w-2 rounded-full",
                isConnected ? "bg-success animate-status-pulse" : "bg-muted",
              )}
            />
            {isConnected ? "Đang kết nối realtime" : "Mất kết nối realtime"}
            {gate && <span className="text-muted"> · {gate.name}</span>}
          </span>
          <Button
            type="button"
            variant="secondary"
            className="h-9 px-3 text-xs"
            leftIcon={<Icon name="refresh" size={15} strokeWidth={2} />}
            onClick={handleRefresh}
          >
            {"L\u00e0m m\u1edbi"}
          </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <EntryColumn
            latestEvent={latestEntryEvent}
            refreshSeq={refreshSeq}
          />
          <ExitColumn
            latestEvent={latestExitEvent}
            paymentConfirmedEvent={paymentConfirmedEvent}
            refreshSeq={refreshSeq}
          />
        </div>
      </Panel>
    </div>
  );
}

// ============================================================
// Cột trái - checkin (giữ nguyên gần như 100% pattern của GateMonitorPage cũ, chỉ đổi khung/
// nhãn nút từ "Khẩn cấp" thành hành động chính thường quy).
// ============================================================
function EntryColumn({
  latestEvent,
  refreshSeq,
}: {
  latestEvent: GateEntryAttemptEvent | null;
  refreshSeq: number;
}) {
  const [cardUid, setCardUid] = useState("");
  const [plate, setPlate] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const plateDirtyRef = useRef(false);

  const { result: ownerLookup, isLooking: isLookingOwner } =
    useVehicleOwnerLookup(plate);
  const {
    submitOverride,
    result: overrideResult,
    isLoading: isSubmittingOverride,
    errorMessage: overrideError,
    reset: resetOverride,
  } = useManualCheckinOverride();

  useEffect(() => {
    setCardUid("");
    setPlate("");
    setConfirmOpen(false);
    plateDirtyRef.current = false;
    resetOverride();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSeq]);

  // Đồng bộ ô nhập theo sự kiện realtime: thẻ MỚI (khác lượt đang xem) thì nạp lại cả 2 ô; vẫn
  // cùng 1 thẻ (AI thất bại liên tiếp) thì chỉ cập nhật biển số khi bảo vệ chưa tự gõ gì.
  useEffect(() => {
    if (!latestEvent) return;
    const nextCardUid = latestEvent.cardUid ?? "";
    const isNewCard = nextCardUid !== cardUid;
    if (isNewCard) {
      setCardUid(nextCardUid);
      setPlate(latestEvent.detectedPlate ?? "");
      plateDirtyRef.current = false;
      resetOverride();
    } else if (!plateDirtyRef.current && latestEvent.detectedPlate) {
      setPlate(latestEvent.detectedPlate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestEvent]);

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
      { onSuccess: () => setConfirmOpen(false) },
    );
  };

  const banner = resolveEntryBanner(latestEvent);
  const latestEntryOwner =
    latestEvent?.cardOwner?.fullName ??
    latestEvent?.cardOwner?.email ??
    "Khach vang lai";

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-subtle p-4">
      <h3 className="text-sm font-semibold text-main">Vào bãi (checkin)</h3>

      <ImageSlot
        label="Ảnh xe vào"
        src={latestEvent?.entryImage ?? null}
        emptyText="Chưa có lượt quét"
        icon="scan"
      />

      {banner && <Banner tone={banner.tone} text={banner.text} />}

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
          label="Biển số (AI nhận diện, có thể sửa)"
          placeholder="Vd: 51H-123.45"
          value={plate}
          onChange={handlePlateChange}
        />
      </div>

      {latestEvent && (
        <p className="text-xs text-muted">
          UID: <strong className="text-body">{latestEvent.cardUid ?? "Khong co UID"}</strong>
          {" · "}
          Nguoi gui: <strong className="text-body">{latestEntryOwner}</strong>
        </p>
      )}

      {latestEvent?.cardOwner && (
        <p className="text-xs text-muted">
          Chủ thẻ vừa quét:{" "}
          <strong className="text-body">
            {latestEvent.cardOwner.fullName ?? latestEvent.cardOwner.email}
          </strong>{" "}
          ({latestEvent.cardOwner.email})
        </p>
      )}

      <div className="rounded-xl border border-subtle bg-accent p-3.5">
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
          Chủ xe đã đăng ký biển số này
        </p>
        {plate.trim().length === 0 && (
          <p className="text-sm text-muted">Nhập biển số để tra cứu.</p>
        )}
        {plate.trim().length > 0 && isLookingOwner && (
          <p className="text-sm text-muted">Đang tra cứu…</p>
        )}
        {plate.trim().length > 0 &&
          !isLookingOwner &&
          ownerLookup &&
          !ownerLookup.exists && (
            <p className="text-sm text-muted">
              Chưa có xe nào đăng ký biển số này.
            </p>
          )}
        {plate.trim().length > 0 &&
          !isLookingOwner &&
          ownerLookup?.exists &&
          !ownerLookup.owner && (
            <p className="text-sm text-muted">
              Xe đã đăng ký nhưng chủ xe không còn hiệu lực.
            </p>
          )}
        {ownerLookup?.owner && (
          <div className="flex items-center gap-2 text-sm text-main">
            <Icon
              name="user"
              size={15}
              strokeWidth={1.9}
              className="shrink-0 text-brand"
            />
            <span>
              <strong>
                {ownerLookup.owner.fullName ?? ownerLookup.owner.email}
              </strong>{" "}
              — {ownerLookup.owner.email}
              {ownerLookup.owner.phoneNumber
                ? ` · ${ownerLookup.owner.phoneNumber}`
                : ""}
            </span>
          </div>
        )}
      </div>

      {overrideError && <ErrorBanner text={overrideError} />}

      {overrideResult && (
        <div className="flex flex-col gap-2 rounded-lg border border-success/20 bg-success/10 p-4 text-sm text-success">
          <div className="flex items-center gap-2">
            <Icon
              name="check"
              size={16}
              strokeWidth={2.4}
              className="shrink-0"
            />
            <span className="font-semibold">
              Đã mở barrier và ghi nhận lượt gửi xe #{overrideResult.id} — biển
              số {overrideResult.registeredPlate}
            </span>
          </div>
        </div>
      )}

      <Button
        type="button"
        id="gate-console-entry-submit-btn"
        leftIcon={<Icon name="check" size={16} strokeWidth={2} />}
        disabled={cardUid.trim().length === 0 || plate.trim().length === 0}
        onClick={() => setConfirmOpen(true)}
      >
        Xác nhận cho xe vào
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận cho xe vào"
        message={
          <>
            Mở barrier và ghi nhận lượt gửi xe với biển số{" "}
            <strong>{plate.trim()}</strong> cho thẻ{" "}
            <strong>{cardUid.trim()}</strong>?
          </>
        }
        confirmLabel="Xác nhận"
        isConfirming={isSubmittingOverride}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

// ============================================================
// Cột phải - checkout (mới). Mô phỏng cấu trúc cột trái: ảnh AI trả về, ô biển số + UID thẻ có
// thể sửa, banner theo outcome, nút submit gọi checkout/manual-override. Kèm khối QR SePay/
// banner phương thức thanh toán chuyển nguyên từ ManualCheckoutPage cũ.
// ============================================================
function ExitColumn({
  latestEvent,
  paymentConfirmedEvent,
  refreshSeq,
}: {
  latestEvent: GateExitAttemptEvent | null;
  paymentConfirmedEvent: {
    sessionId: string;
    referenceCode: string;
    exitPlate: string;
  } | null;
  refreshSeq: number;
}) {
  const [cardUid, setCardUid] = useState("");
  const [plate, setPlate] = useState("");
  const [exitScanId, setExitScanId] = useState("");
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const plateDirtyRef = useRef(false);
  const { submitCheckout, result, isLoading, errorMessage, reset } =
    useManualCheckoutOverride();

  useEffect(() => {
    setCardUid("");
    setPlate("");
    setExitScanId("");
    setPaymentConfirmed(false);
    plateDirtyRef.current = false;
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSeq]);

  useEffect(() => {
    if (!latestEvent) return;
    const nextCardUid = latestEvent.cardUid ?? "";
    const isNewAttempt = latestEvent.exitScanId
      ? latestEvent.exitScanId !== exitScanId
      : nextCardUid !== cardUid;
    if (isNewAttempt) {
      setCardUid(nextCardUid);
      setExitScanId(latestEvent.exitScanId ?? "");
      setPlate(latestEvent.detectedPlate ?? "");
      plateDirtyRef.current = false;
      setPaymentConfirmed(false);
      reset();
    } else if (!plateDirtyRef.current && latestEvent.detectedPlate) {
      setPlate(latestEvent.detectedPlate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestEvent]);

  // Khớp sự kiện WebSocket thanh toán với đúng lượt checkout đang hiển thị theo referenceCode -
  // tránh nhận nhầm xác nhận của 1 lượt checkout SePay khác đang diễn ra song song.
  useEffect(() => {
    const referenceCode =
      result?.referenceCode ?? latestEvent?.session?.referenceCode;
    if (
      paymentConfirmedEvent &&
      referenceCode &&
      paymentConfirmedEvent.referenceCode === referenceCode
    ) {
      setPaymentConfirmed(true);
    }
  }, [latestEvent?.session?.referenceCode, paymentConfirmedEvent, result?.referenceCode]);

  const socketCheckoutResult: CheckoutDisplayResult | null = latestEvent?.session
    ? {
        id: latestEvent.session.id as number,
        entryTime: latestEvent.session.entryTime,
        exitTime: latestEvent.session.exitTime,
        exitPlate: latestEvent.session.exitPlate,
        feeToBePaid: latestEvent.session.feeToBePaid,
        paymentMethod: latestEvent.session.paymentMethod,
        durationMinutes: latestEvent.session.durationMinutes,
        qrCode: latestEvent.session.qrCode,
        referenceCode: latestEvent.session.referenceCode,
        coveredByPackage: latestEvent.session.coveredByPackage,
        charge: latestEvent.session.charge,
      }
    : null;
  const displayResult = result ?? socketCheckoutResult;

  const handlePlateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    plateDirtyRef.current = true;
    setPlate(e.target.value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plate.trim()) return;
    setPaymentConfirmed(false);
    submitCheckout({
      plate: plate.trim(),
      cardUid: cardUid.trim() || undefined,
      exitScanId: exitScanId || undefined,
    });
  };

  const handleCheckoutAnother = () => {
    setCardUid("");
    setPlate("");
    setExitScanId("");
    setPaymentConfirmed(false);
    plateDirtyRef.current = false;
    reset();
  };

  const isAwaitingSepay =
    displayResult?.paymentMethod === "SEPAY_PENDING" && !paymentConfirmed;
  const methodInfo = displayResult
    ? PAYMENT_METHOD_INFO[displayResult.paymentMethod]
    : null;
  const hasSocketCheckout = Boolean(socketCheckoutResult);
  const latestExitOwner =
    latestEvent?.cardOwner?.fullName ??
    latestEvent?.cardOwner?.email ??
    "Khach vang lai";
  const banner = resolveExitBanner(latestEvent);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-subtle p-4">
      <h3 className="text-sm font-semibold text-main">Ra bãi (checkout)</h3>

      <ImageSlot
        label="Ảnh xe ra"
        src={latestEvent?.exitImage ?? null}
        emptyText="Chưa có lượt quét"
        icon="car"
      />

      {banner && <Banner tone={banner.tone} text={banner.text} />}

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
            label="Biển số (AI nhận diện, có thể sửa)"
            placeholder="Vd: 51H-123.45"
            value={plate}
            onChange={handlePlateChange}
          />
        </div>

        {latestEvent && (
          <p className="text-xs text-muted">
            UID: <strong className="text-body">{latestEvent.cardUid ?? "Khong co UID"}</strong>
            {" · "}
            Nguoi gui: <strong className="text-body">{latestExitOwner}</strong>
          </p>
        )}

        {errorMessage && <ErrorBanner text={errorMessage} />}

        {displayResult && methodInfo && (
          <div
            className={clsx(
              "flex flex-col gap-3 rounded-lg border p-4 text-sm",
              !isAwaitingSepay &&
                methodInfo.tone === "success" &&
                "border-success/20 bg-success/10 text-success",
              !isAwaitingSepay &&
                methodInfo.tone === "info" &&
                "border-info/20 bg-info/10 text-info",
              !isAwaitingSepay &&
                methodInfo.tone === "warning" &&
                "border-warning/20 bg-warning/10 text-warning",
              isAwaitingSepay && "border-warning/20 bg-warning/10 text-warning",
            )}
          >
            {displayResult.paymentMethod === "SEPAY_PENDING" && paymentConfirmed ? (
              <div className="flex items-center gap-2 font-semibold text-success">
                <Icon
                  name="check"
                  size={16}
                  strokeWidth={2.4}
                  className="shrink-0"
                />
                <span>Đã thanh toán qua SePay - xe có thể rời bãi</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 font-semibold">
                <Icon
                  name={isAwaitingSepay ? "clock" : "check"}
                  size={16}
                  strokeWidth={2.4}
                  className="shrink-0"
                />
                <span>{methodInfo.title}</span>
              </div>
            )}

            <div className="flex flex-col gap-1 text-body">
              <span>
                Biển số: <strong>{displayResult.exitPlate}</strong>
              </span>
              {displayResult.exitTime && (
                <span>
                  Thời gian gửi:{" "}
                  <strong>
                    {formatParkingDuration(
                      displayResult.entryTime,
                      displayResult.exitTime,
                      displayResult.durationMinutes,
                    )}
                  </strong>
                  <span className="text-muted">
                    {" "}
                    ({formatClock(displayResult.entryTime)} →{" "}
                    {formatClock(displayResult.exitTime)})
                  </span>
                </span>
              )}
              <span>
                Phí gửi xe:{" "}
                <strong>{formatMoney(displayResult.feeToBePaid ?? 0)}</strong>
              </span>
              {displayResult.charge && (
                <>
                  <span>
                    Phí lượt:{" "}
                    <strong>
                      {displayResult.coveredByPackage
                        ? `Miễn theo gói (${formatMoney(displayResult.charge.baseFee)})`
                        : formatMoney(displayResult.charge.baseFee)}
                    </strong>
                  </span>
                  <span>
                    Phụ phí qua đêm:{" "}
                    <strong
                      className={
                        displayResult.charge.overnightPenalty > 0
                          ? "text-warning"
                          : undefined
                      }
                    >
                      {formatMoney(displayResult.charge.overnightPenalty)}
                    </strong>
                  </span>
                  <span>
                    Gói hiệu lực:{" "}
                    <strong>{displayResult.coveredByPackage ? "Có" : "Không"}</strong>
                  </span>
                </>
              )}
            </div>

            {isAwaitingSepay && displayResult.qrCode && (
              <div className="flex flex-col items-center gap-2 rounded-lg bg-surface p-4">
                <img
                  src={displayResult.qrCode}
                  alt="QR chuyển khoản SePay"
                  className="h-56 w-56 rounded-lg border border-subtle object-contain"
                />
                <span className="text-xs text-muted">
                  Mã tham chiếu:{" "}
                  <strong className="text-body">{displayResult.referenceCode}</strong>
                </span>
                <span className="flex items-center gap-1.5 text-xs text-muted">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-warning" />
                  Đang chờ khách chuyển khoản…
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2.5">
          <Button
            type="submit"
            id="manual-checkout-submit-btn"
            isLoading={isLoading}
            disabled={!plate.trim() || isLoading || hasSocketCheckout}
          >
            Xác nhận check-out
          </Button>
          {result && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleCheckoutAnother}
            >
              Check-out xe khác
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function ImageSlot({
  label,
  src,
  emptyText,
  icon,
}: {
  label: string;
  src: string | null;
  emptyText: string;
  icon: "scan" | "car";
}) {
  return (
    <div>
      <span className="form-label mb-2 block">{label}</span>
      <div className="flex min-h-[200px] items-center justify-center overflow-hidden rounded-2xl border border-subtle bg-accent">
        {src ? (
          <img
            src={src}
            alt={label}
            className="max-h-64 w-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 p-6 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-surface text-muted">
              <Icon name={icon} size={22} strokeWidth={1.7} />
            </span>
            <span className="text-xs text-muted">{emptyText}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Banner({
  tone,
  text,
}: {
  tone: "success" | "warning" | "danger" | "muted";
  text: string;
}) {
  return (
    <div
      className={clsx(
        "flex items-start gap-2.5 rounded-lg border p-3 text-sm",
        tone === "success" && "border-success/20 bg-success/10 text-success",
        tone === "warning" && "border-warning/20 bg-warning/10 text-warning",
        tone === "danger" && "border-danger/20 bg-danger/10 text-danger",
        tone === "muted" && "border-subtle bg-accent text-muted",
      )}
      role={tone === "danger" ? "alert" : undefined}
    >
      <Icon
        name={tone === "success" ? "check" : "bell"}
        size={16}
        strokeWidth={2}
        className="mt-0.5 shrink-0"
      />
      <span>{text}</span>
    </div>
  );
}

function ErrorBanner({ text }: { text: string }) {
  return (
    <div
      className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
      role="alert"
    >
      <Icon name="bell" size={16} strokeWidth={2} className="mt-0.5 shrink-0" />
      <span>{text}</span>
    </div>
  );
}

interface BannerInfo {
  tone: "success" | "warning" | "danger" | "muted";
  text: string;
}

function resolveEntryBanner(
  latestEvent: GateEntryAttemptEvent | null,
): BannerInfo | null {
  if (!latestEvent) {
    return { tone: "muted", text: "Chưa có lượt quét thẻ nào." };
  }

  if (latestEvent.outcome === "MATCHED") {
    return {
      tone: "success",
      text: `Đã cho vào — biển số ${latestEvent.detectedPlate ?? latestEvent.session?.entryPlate}.`,
    };
  }

  if (latestEvent.requiresEmergency) {
    return {
      tone: "danger",
      text: `Đã quét thẻ ${latestEvent.attemptCount} lần liên tiếp mà AI không nhận diện được biển số — cần bảo vệ can thiệp thủ công.`,
    };
  }

  const reason =
    latestEvent.outcome === "PLATE_MISMATCH"
      ? "biển số không khớp xe đã đăng ký"
      : "chưa nhận diện được biển số";
  return {
    tone: "warning",
    text: `Lần quét thứ ${latestEvent.attemptCount}/3: ${reason}.`,
  };
}

function resolveExitBanner(
  latestEvent: GateExitAttemptEvent | null,
): BannerInfo | null {
  if (!latestEvent) {
    return { tone: "muted", text: "Chưa có lượt quét thẻ nào." };
  }

  if (
    latestEvent.outcome === "MATCHED" &&
    latestEvent.session?.paymentMethod === "SEPAY_PENDING"
  ) {
    return {
      tone: "warning",
      text: `Dang cho thanh toan SePay cho bien so ${latestEvent.detectedPlate ?? latestEvent.session?.exitPlate}.`,
    };
  }
  if (latestEvent.outcome === "MATCHED") {
    return {
      tone: "success",
      text: `Đã checkout — biển số ${latestEvent.detectedPlate ?? latestEvent.session?.exitPlate}.`,
    };
  }

  if (latestEvent.outcome === "PLATE_DETECTED") {
    return {
      tone: "warning",
      text: `AI đã đọc biển số ${latestEvent.detectedPlate ?? ""} từ nút emergency - kiểm tra rồi bấm xác nhận check-out.`,
    };
  }

  if (latestEvent.outcome === "SESSION_NOT_FOUND") {
    return {
      tone: "danger",
      text: `Khong tim thay phien dang gui cho bien so ${latestEvent.detectedPlate ?? ""}.`,
    };
  }

  if (latestEvent.requiresEmergency) {
    return {
      tone: "danger",
      text: `Đã quét thẻ ${latestEvent.attemptCount} lần liên tiếp mà AI không xác nhận được đúng xe — cần bảo vệ can thiệp thủ công.`,
    };
  }

  const reason =
    latestEvent.outcome === "PLATE_MISMATCH"
      ? "biển số không khớp xe đang gửi trong phiên"
      : "chưa nhận diện được biển số";
  return {
    tone: "warning",
    text: `Lần quét thứ ${latestEvent.attemptCount}/3: ${reason}.`,
  };
}
