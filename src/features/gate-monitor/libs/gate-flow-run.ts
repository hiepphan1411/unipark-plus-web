import { EMPTY_STEP, type FlowStepDef, type StepState } from '@shared/ui/flow';
import type { FlowStep } from '@shared/models/dev-flow.model';
import type { GateFlowEvent } from '@shared/models/gate-monitor.model';

export type GateMode = 'auto' | 'manual';

export const GATE_MODES: { value: GateMode; label: string }[] = [
  { value: 'auto', label: 'Tự động' },
  { value: 'manual', label: 'Thủ công' },
];

// Thứ tự bước khớp đúng thứ tự BE phát (VehicleCheckinService.runEntryFlow/runExitFlow +
// openSession/closeSession) - cùng nhãn với trang "Test luồng gửi xe".
export const ENTRY_STEPS: FlowStepDef<FlowStep>[] = [
  { step: 'CARD', label: 'Xác thực thẻ RFID', icon: 'card' },
  { step: 'SESSION', label: 'Kiểm tra xe đang gửi', icon: 'search' },
  { step: 'AI', label: 'Chụp ảnh + nhận diện biển (AI)', icon: 'scan' },
  { step: 'MATCH', label: 'Khớp xe đã đăng ký', icon: 'car' },
  { step: 'SAVE', label: 'Mở phiên gửi xe', icon: 'enter' },
  { step: 'NOTIFY', label: 'Thông báo cho chủ xe', icon: 'bell' },
  { step: 'BARRIER', label: 'Mở barrier - xe qua - đóng', icon: 'exit' },
];

export const EXIT_STEPS: FlowStepDef<FlowStep>[] = [
  { step: 'CARD', label: 'Xác thực thẻ RFID', icon: 'card' },
  { step: 'SESSION', label: 'Tìm phiên đang gửi', icon: 'search' },
  { step: 'AI', label: 'Chụp ảnh + nhận diện biển (AI)', icon: 'scan' },
  { step: 'MATCH', label: 'Khớp biển lúc vào', icon: 'car' },
  { step: 'PRICING', label: 'Tính phí (lượt + qua đêm)', icon: 'chart' },
  { step: 'PACKAGE', label: 'Kiểm tra gói tháng', icon: 'ticket' },
  { step: 'PAYMENT', label: 'Thanh toán', icon: 'wallet' },
  { step: 'SAVE', label: 'Đóng phiên gửi xe', icon: 'exit' },
  { step: 'REPUTATION', label: 'Điểm uy tín', icon: 'shield' },
  { step: 'NOTIFY', label: 'Thông báo cho chủ xe', icon: 'bell' },
  { step: 'BARRIER', label: 'Mở barrier - xe qua - đóng', icon: 'enter' },
];

/** 1 lượt xử lý ở 1 cổng - dựng từ chuỗi sự kiện 'gate:flow-event' cùng runId. */
export interface GateFlowRun {
  runId: string;
  cardUid: string | null;
  steps: Partial<Record<FlowStep, StepState>>;
  /** Barrier đã đóng (xe qua hết) - lượt kết thúc trọn vẹn. */
  finished: boolean;
}

export function applyGateFlowEvent(run: GateFlowRun | null, event: GateFlowEvent): GateFlowRun {
  const current =
    run && run.runId === event.runId
      ? run
      : { runId: event.runId, cardUid: event.cardUid, steps: {}, finished: false };
  if (event.kind === 'log') return current;

  const at = new Date(event.at).getTime();
  const previous = current.steps[event.step] ?? EMPTY_STEP;
  return {
    ...current,
    steps: {
      ...current.steps,
      [event.step]: {
        status: event.status,
        message: event.message,
        // Bước tức thời (không có sự kiện running) thì coi như bắt đầu và xong cùng lúc
        startedAt: previous.startedAt ?? at,
        endedAt: event.status === 'running' ? null : at,
      },
    },
  };
}

/**
 * Cập nhật bước BARRIER từ sự kiện ngoài luồng (barrier đã đóng, SePay đã nhận tiền). Chỉ áp
 * dụng khi lượt hiện tại đang chờ ở bước này - 1 cổng chỉ xử lý 1 xe tại 1 thời điểm.
 */
export function updateBarrierStep(
  run: GateFlowRun | null,
  status: 'running' | 'success',
  message: string,
): GateFlowRun | null {
  const barrier = run?.steps.BARRIER;
  if (!run || barrier?.status !== 'running') return run;
  return {
    ...run,
    finished: status === 'success',
    steps: {
      ...run.steps,
      BARRIER: {
        ...barrier,
        status,
        message,
        endedAt: status === 'success' ? Date.now() : null,
      },
    },
  };
}

export function hasFailed(run: GateFlowRun | null): boolean {
  return !!run && Object.values(run.steps).some((step) => step?.status === 'error');
}

/** Lượt đã xong thì bước BE không chạy tới (vd khách có gói thì không trừ ví) hiện là "bỏ qua". */
export function stepsForDisplay(
  run: GateFlowRun | null,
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
