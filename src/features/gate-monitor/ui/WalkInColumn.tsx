import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { FlowStrip } from '@shared/ui/flow';
import { Icon } from '@shared/ui/layout';
import { MonitorColumn } from '@shared/ui/MonitorColumn';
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
import { ResultLine } from './gate-console-parts';
import { GuestPaymentPanel } from './GuestPaymentPanel';
import { useAuthStore } from '@shared/store/auth.store';
import { useFaceReveal } from '../libs/use-face-reveal';
import { EvidenceImage, FaceEvidence, FaceRevealBar, LiveCamera, Notice } from './walk-in-parts';

interface WalkInColumnProps {
  direction: WalkInDirection;
  run: WalkInRunState | null;
  config: WalkInConfig | null;
  isConnected: boolean;
  focus: boolean;
  onCancel: () => void;
  onClose: () => void;
}

export function WalkInColumn({ direction, run, config, isConnected, focus, onCancel, onClose }: WalkInColumnProps) {
  const isEntry = direction === 'entry';
  const defs = isEntry ? ENTRY_STEPS : EXIT_STEPS;
  const active = isRunActive(run);
  // Đã có kết quả cuối (vd đang chờ thanh toán) thì không cho huỷ - phiên đã ghi nhận xong
  const cancellable = active && !run?.result;
  const faceRunning = active && run?.steps.FACE?.status === 'running';

  return (
    <MonitorColumn
      title={isEntry ? 'Vào bãi - khách vãng lai' : 'Ra bãi - khách vãng lai'}
      focus={focus}
      aside={
        cancellable ? (
          <Button type="button" size="sm" variant="neutral" onClick={onCancel}>
            Huỷ lượt
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="neutral"
            leftIcon={<Icon name="card" size={15} strokeWidth={2} />}
            onClick={onClose}
          >
            Về luồng thẻ
          </Button>
        )
      }
      media={<LiveCamera streamUrl={config?.faceCamera?.streamUrl ?? null} active={faceRunning} />}
    >
      {faceRunning && run?.steps.FACE?.message && (
        <p className="text-center text-[14px] font-medium text-brand">{run.steps.FACE.message}</p>
      )}

      <FlowStrip
        title={isEntry ? 'Quy trình check-in khách vãng lai' : 'Quy trình check-out khách vãng lai'}
        defs={defs}
        steps={stepsForDisplay(run, defs)}
        isRunning={active}
        connected={isConnected}
        doneLabel={isEntry ? 'Xe đã vào bãi' : 'Xe đã rời bãi'}
      />

      {run?.result && <ResultCard result={run.result} paymentConfirmed={run.paymentConfirmed} />}
    </MonitorColumn>
  );
}

function ResultCard({ result, paymentConfirmed }: { result: WalkInResult; paymentConfirmed: boolean }) {
  const isExit = result.direction === 'exit';
  const failed = result.outcome === 'FAILED' || result.outcome === 'CANCELLED';
  const awaitingPayment = result.outcome === 'AWAITING_PAYMENT' && !paymentConfirmed;
  const session = result.session;
  const face = useFaceReveal(result);
  const user = useAuthStore((s) => s.user);
  const hasFace = Boolean(result.faceImage || (isExit && result.entryFaceImage));
  const watermark = `${user?.fullName ?? user?.email ?? 'UniPark'} | ${formatDateTime(face.viewedAt ?? new Date().toISOString())}`;

  return (
    <div className="flex flex-col gap-3.5 rounded-[20px] bg-main/[0.035] p-4">
      {failed && <Notice tone={result.outcome === 'CANCELLED' ? 'warning' : 'danger'}>{result.message}</Notice>}
      {!failed && !isExit && <Notice tone="success">{result.message}</Notice>}
      {!failed && isExit && (
        <Notice tone={awaitingPayment ? 'warning' : 'success'}>
          {awaitingPayment ? result.message : 'Đã thanh toán, barrier cổng ra đã mở'}
        </Notice>
      )}

      <div className={clsx('grid gap-3', isExit ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2')}>
        {isExit && (
          <FaceEvidence label="Khuôn mặt lúc vào" src={result.entryFaceImage} revealed={face.revealed} watermark={watermark} />
        )}
        <FaceEvidence
          label={isExit ? 'Khuôn mặt lúc ra' : 'Khuôn mặt'}
          src={result.faceImage}
          revealed={face.revealed}
          watermark={watermark}
        />
        <EvidenceImage label="Biển số" src={result.plateImage} />
      </div>

      {hasFace && (
        <FaceRevealBar
          revealed={face.revealed}
          isRevealing={face.isRevealing}
          errorMessage={face.errorMessage}
          onReveal={face.reveal}
          onHide={face.hide}
        />
      )}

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

      {awaitingPayment && session && (
        <GuestPaymentPanel
          sessionId={session.id}
          plate={result.plate}
          amount={session.feeToBePaid}
          qrCode={session.qrCode}
          referenceCode={session.referenceCode}
        />
      )}
    </div>
  );
}
