import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { FlowProgress } from '@shared/ui/flow';
import { Icon } from '@shared/ui/layout';
import { PlateTag } from '@shared/ui/PlateTag';
import { formatDateTime, formatDuration, formatMoney } from '@shared/utils/format.utils';
import type { WalkInConfig, WalkInDirection, WalkInResult } from '@shared/models/walk-in.model';
import {
  ENTRY_STEPS,
  EXIT_STEPS,
  isRunActive,
  stepsForDisplay,
  type WalkInRunState,
} from '../libs/walk-in-run';
import { EvidenceImage, LiveCamera, Notice, ResultLine } from './walk-in-parts';

interface WalkInColumnProps {
  direction: WalkInDirection;
  run: WalkInRunState | null;
  config: WalkInConfig | null;
  isConnected: boolean;
  isStarting: boolean;
  onStart: () => void;
  onCancel: () => void;
}

// ============================================================
// 1 cột của màn "Khách vãng lai" (vào hoặc ra). Bấm nút là BE tự chạy cả lượt: bước khuôn mặt
// hiện hình trực tiếp từ ESP32-CAM tới khi chụp được ảnh đạt, sau đó là biển số, phiên, (lượt ra:
// phí + QR), barrier. Kết quả luôn kèm ảnh minh chứng khuôn mặt + biển số.
// ============================================================
export function WalkInColumn({
  direction,
  run,
  config,
  isConnected,
  isStarting,
  onStart,
  onCancel,
}: WalkInColumnProps) {
  const isEntry = direction === 'entry';
  const defs = isEntry ? ENTRY_STEPS : EXIT_STEPS;
  const active = isRunActive(run);
  // Đã có kết quả cuối (vd đang chờ thanh toán) thì không cho huỷ - phiên đã ghi nhận xong
  const cancellable = active && !run?.result;
  const faceRunning = active && run?.steps.FACE?.status === 'running';
  const plateCamera = isEntry ? config?.entryPlateCamera : config?.exitPlateCamera;
  const missingCameras = [
    !config?.faceCamera?.captureUrl && 'khuôn mặt',
    !plateCamera?.captureUrl && `biển số ${isEntry ? 'vào' : 'ra'}`,
  ].filter(Boolean);

  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-card bg-surface p-5 shadow-card">
      <div className="flex items-center gap-3">
        <h3 className="min-w-0 flex-1 text-[20px] font-bold tracking-[-.025em] text-main">
          {isEntry ? 'Vào bãi' : 'Ra bãi'}
        </h3>
        {cancellable ? (
          <Button type="button" variant="neutral" onClick={onCancel}>
            Huỷ lượt
          </Button>
        ) : (
          <Button
            type="button"
            isLoading={isStarting}
            disabled={isStarting || active}
            leftIcon={<Icon name={isEntry ? 'enter' : 'exit'} size={16} strokeWidth={2} />}
            onClick={onStart}
          >
            {isEntry ? 'Check-in' : 'Check-out'}
          </Button>
        )}
      </div>

      {missingCameras.length > 0 && (
        <Notice tone="warning">
          Chưa cấu hình camera {missingCameras.join(', ')} trong bảng camera_configs - lượt sẽ dừng ở
          bước chụp ảnh.
        </Notice>
      )}

      <div>
        <span className="mb-1.5 block px-1 text-[13px] font-medium text-muted">Camera khuôn mặt</span>
        <LiveCamera streamUrl={config?.faceCamera?.streamUrl ?? null} active={faceRunning} />
        {faceRunning && run?.steps.FACE?.message && (
          <p className="mt-2 text-center text-[14px] font-medium text-brand">{run.steps.FACE.message}</p>
        )}
      </div>

      <FlowProgress
        compact
        title={isEntry ? 'Quy trình check-in khách vãng lai' : 'Quy trình check-out khách vãng lai'}
        defs={defs}
        steps={stepsForDisplay(run, defs)}
        isRunning={active}
        connected={isConnected}
        doneLabel={isEntry ? 'Xe đã vào bãi' : 'Xe đã rời bãi'}
      />

      {run?.result && (
        <ResultCard result={run.result} paymentConfirmed={run.paymentConfirmed} />
      )}
    </div>
  );
}

function ResultCard({ result, paymentConfirmed }: { result: WalkInResult; paymentConfirmed: boolean }) {
  const isExit = result.direction === 'exit';
  const failed = result.outcome === 'FAILED' || result.outcome === 'CANCELLED';
  const awaitingPayment = result.outcome === 'AWAITING_PAYMENT' && !paymentConfirmed;
  const session = result.session;

  return (
    <div className="flex flex-col gap-3.5 rounded-[20px] bg-main/[0.035] p-4">
      {failed && <Notice tone={result.outcome === 'CANCELLED' ? 'warning' : 'danger'}>{result.message}</Notice>}
      {!failed && !isExit && <Notice tone="success">{result.message}</Notice>}
      {!failed && isExit && (
        <Notice tone={awaitingPayment ? 'warning' : 'success'}>
          {awaitingPayment ? result.message : 'Đã thanh toán, barrier cổng ra đã được mở'}
        </Notice>
      )}

      {/* Minh chứng: lượt ra đặt khuôn mặt lúc vào cạnh lúc ra để bảo vệ tự đối chiếu */}
      <div className={clsx('grid gap-3', isExit ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2')}>
        {isExit && <EvidenceImage label="Khuôn mặt lúc vào" src={result.entryFaceImage} />}
        <EvidenceImage label={isExit ? 'Khuôn mặt lúc ra' : 'Khuôn mặt'} src={result.faceImage} />
        <EvidenceImage label="Biển số" src={result.plateImage} />
      </div>

      <div className="flex flex-col divide-y divide-subtle">
        {result.plate && (
          <ResultLine label="Biển số">
            <PlateTag plate={result.plate} size="sm" />
          </ResultLine>
        )}
        {result.faceMatchScore != null && (
          <ResultLine label="Độ giống khuôn mặt">
            <span className={clsx('font-semibold tabular-nums', result.faceMatchScore >= (result.faceMatchThreshold ?? 1) ? 'text-success' : 'text-danger')}>
              {result.faceMatchScore.toFixed(3)}
            </span>
            {result.faceMatchThreshold != null && (
              <span className="text-muted"> / ngưỡng {result.faceMatchThreshold.toFixed(3)}</span>
            )}
          </ResultLine>
        )}
        {session && <ResultLine label="Phiên">#{session.id}</ResultLine>}
        {session && <ResultLine label="Giờ vào">{formatDateTime(session.entryTime)}</ResultLine>}
        {session?.exitTime && <ResultLine label="Giờ ra">{formatDateTime(session.exitTime)}</ResultLine>}
        {session?.durationMinutes != null && (
          <ResultLine label="Thời gian gửi">{formatDuration(session.durationMinutes)}</ResultLine>
        )}
        {session?.charge && (
          <ResultLine label="Phí lượt">{formatMoney(session.charge.baseFee)}</ResultLine>
        )}
        {session?.charge?.isOvernight && (
          <ResultLine label="Phạt qua đêm">
            <span className="text-warning">{formatMoney(session.charge.overnightPenalty)}</span>
          </ResultLine>
        )}
        {session?.feeToBePaid != null && (
          <ResultLine label="Tổng thu">
            <strong className="text-[17px] text-main tabular-nums">{formatMoney(session.feeToBePaid)}</strong>
          </ResultLine>
        )}
      </div>

      {awaitingPayment && session?.qrCode && (
        <div className="flex flex-col items-center gap-2.5 rounded-[18px] bg-surface p-4">
          {/* Khung trắng cố định: camera/app ngân hàng chỉ đọc chắc mã đen trên nền sáng */}
          <span className="rounded-[18px] bg-white p-3">
            <img src={session.qrCode} alt="QR chuyển khoản SePay" className="h-52 w-52 object-contain" />
          </span>
          <span className="text-[13px] text-muted">
            Mã tham chiếu: <strong className="font-mono text-main">{session.referenceCode}</strong>
          </span>
          <span className="flex items-center gap-1.5 text-[13px] text-muted">
            <span className="h-2 w-2 animate-status-pulse rounded-full bg-warning" />
            Đang chờ khách chuyển khoản, SePay xác nhận đủ tiền là barrier tự mở
          </span>
        </div>
      )}
    </div>
  );
}
