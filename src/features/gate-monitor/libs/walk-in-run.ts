import { EMPTY_STEP, type FlowStepDef, type StepState } from '@shared/ui/flow';
import type { FlowStep, FlowStepStatus } from '@shared/models/dev-flow.model';
import type { WalkInFlowEvent, WalkInResult } from '@shared/models/walk-in.model';

// Thứ tự khớp BE WalkInFlowService.runCheckin / runCheckout (+ openSession/closeSession)
export const ENTRY_STEPS: FlowStepDef<FlowStep>[] = [
  { step: 'FACE', label: 'Chụp khuôn mặt', icon: 'user' },
  { step: 'AI', label: 'Đọc biển số (AI)', icon: 'scan' },
  { step: 'SESSION', label: 'Kiểm tra biển đã có phiên chưa', icon: 'search' },
  { step: 'SAVE', label: 'Mở phiên + lưu minh chứng', icon: 'enter' },
  { step: 'BARRIER', label: 'Mở barrier - xe qua - đóng', icon: 'exit' },
];

export const EXIT_STEPS: FlowStepDef<FlowStep>[] = [
  { step: 'AI', label: 'Đọc biển số (AI)', icon: 'scan' },
  { step: 'SESSION', label: 'Tìm phiên khách vãng lai', icon: 'search' },
  { step: 'FACE', label: 'Xác minh khuôn mặt', icon: 'user' },
  { step: 'PRICING', label: 'Tính phí (lượt + qua đêm)', icon: 'chart' },
  { step: 'SAVE', label: 'Ghi nhận giờ ra', icon: 'clock' },
  { step: 'PAYMENT', label: 'Thanh toán QR SePay', icon: 'wallet' },
  { step: 'BARRIER', label: 'Mở barrier - xe qua - đóng', icon: 'enter' },
];

/** 1 lượt khách vãng lai ở 1 cổng - dựng từ walkin:flow-event cùng runId + walkin:result. */
export interface WalkInRunState {
  runId: string;
  steps: Partial<Record<FlowStep, StepState>>;
  result: WalkInResult | null;
  paymentConfirmed: boolean;
  /** Barrier đã đóng sau khi xe qua - lượt kết thúc trọn vẹn. */
  finished: boolean;
}

export function newRun(runId: string): WalkInRunState {
  return { runId, steps: {}, result: null, paymentConfirmed: false, finished: false };
}

function setStep(
  run: WalkInRunState,
  step: FlowStep,
  status: FlowStepStatus,
  message: string,
  at = Date.now(),
): WalkInRunState {
  const previous = run.steps[step] ?? EMPTY_STEP;
  return {
    ...run,
    steps: {
      ...run.steps,
      [step]: {
        status,
        message,
        startedAt: previous.startedAt ?? at,
        endedAt: status === 'running' ? null : at,
      },
    },
  };
}

export function applyFlowEvent(run: WalkInRunState | null, event: WalkInFlowEvent): WalkInRunState {
  const current = run && run.runId === event.runId ? run : newRun(event.runId);
  if (event.kind === 'log') return current;
  return setStep(current, event.step, event.status, event.message, new Date(event.at).getTime());
}

export function applyResult(run: WalkInRunState | null, result: WalkInResult): WalkInRunState {
  const current = run && run.runId === result.runId ? run : newRun(result.runId);
  return { ...current, result, finished: result.outcome === 'FAILED' || result.outcome === 'CANCELLED' };
}

/** Webhook SePay (hoặc nút giả lập) báo đủ tiền -> BE đã gửi OPEN cho barrier cổng ra. */
export function applyPaymentConfirmed(run: WalkInRunState | null, referenceCode: string): WalkInRunState | null {
  if (!run?.result?.session?.referenceCode || run.result.session.referenceCode !== referenceCode) {
    return run;
  }
  const paid = setStep({ ...run, paymentConfirmed: true }, 'PAYMENT', 'success', 'Đã nhận đủ tiền');
  return setStep(paid, 'BARRIER', 'running', 'Đã gửi lệnh mở barrier - chờ xe qua hết');
}

export function applyBarrierClosed(run: WalkInRunState | null): WalkInRunState | null {
  if (run?.steps.BARRIER?.status !== 'running') return run;
  return { ...setStep(run, 'BARRIER', 'success', 'Xe đã qua hết, barrier đã đóng'), finished: true };
}

export function isRunActive(run: WalkInRunState | null): boolean {
  if (!run || run.finished) return false;
  return !Object.values(run.steps).some((step) => step?.status === 'error');
}

/** Lượt xong thì bước BE không chạy tới hiện là "bỏ qua" thay vì treo ở "chưa chạy". */
export function stepsForDisplay(
  run: WalkInRunState | null,
  defs: FlowStepDef<FlowStep>[],
): Record<string, StepState> {
  if (!run) return {};
  if (!run.finished) return run.steps;
  return Object.fromEntries(
    defs.map((def) => {
      const state = run.steps[def.step] ?? EMPTY_STEP;
      return [def.step, state.status === 'pending' ? { ...state, status: 'skipped' } : state];
    }),
  );
}
