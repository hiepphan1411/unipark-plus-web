import { useCallback, useEffect, useRef, useState } from 'react';
import { devFlowService, newRunId } from '@shared/services/dev-flow.service';
import type {
  DevFlowEvent,
  FlowLogLevel,
  FlowStep,
  FlowStepStatus,
} from '@shared/models/dev-flow.model';

export interface StepState {
  status: FlowStepStatus;
  message: string | null;
  startedAt: number | null;
  endedAt: number | null;
}

export interface LogLine {
  id: number;
  at: string;
  level: FlowLogLevel;
  step: FlowStep | null;
  message: string;
}

type Steps = Record<FlowStep, StepState>;

const EMPTY_STEP: StepState = { status: 'pending', message: null, startedAt: null, endedAt: null };
// Socket lỡ mất sự kiện (vd mất kết nối) -> phát lại từ response cho người xem vẫn thấy từng bước
const REPLAY_GAP_MS = 140;

function freshSteps(order: FlowStep[]): Steps {
  return Object.fromEntries(order.map((step) => [step, { ...EMPTY_STEP }])) as Steps;
}

// ============================================================
// Trạng thái 1 lần chạy luồng test: gom sự kiện realtime từ /ws/dev-flow (lọc đúng runId) thành
// trạng thái từng bước + dòng log. Response REST cuối cùng là nguồn chuẩn: nếu socket không
// kịp gửi gì thì phát lại toàn bộ sự kiện trong response theo nhịp ngắn.
// ============================================================
export function useFlowRun(order: FlowStep[]) {
  const [steps, setSteps] = useState<Steps>(() => freshSteps(order));
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [connected, setConnected] = useState(false);
  const runIdRef = useRef<string | null>(null);
  const receivedRef = useRef(0);
  const logSeq = useRef(0);

  const apply = useCallback((event: DevFlowEvent) => {
    const at = new Date(event.at).getTime();
    if (event.kind === 'log') {
      logSeq.current += 1;
      const line: LogLine = {
        id: logSeq.current,
        at: event.at,
        level: event.level,
        step: event.step,
        message: event.message,
      };
      setLogs((current) => [...current, line]);
      return;
    }
    setSteps((current) => {
      const previous = current[event.step] ?? EMPTY_STEP;
      return {
        ...current,
        [event.step]: {
          status: event.status,
          message: event.message,
          // Bước tức thời (không có sự kiện running) thì coi như bắt đầu và xong cùng lúc
          startedAt: previous.startedAt ?? at,
          endedAt: event.status === 'running' ? null : at,
        },
      };
    });
  }, []);

  useEffect(
    () =>
      devFlowService.connect((event) => {
        if (event.runId !== runIdRef.current) return;
        receivedRef.current += 1;
        apply(event);
      }, setConnected),
    [apply],
  );

  /** Bắt đầu 1 lần chạy mới - trả runId để gửi kèm request. */
  const begin = useCallback(() => {
    const runId = newRunId();
    runIdRef.current = runId;
    receivedRef.current = 0;
    setSteps(freshSteps(order));
    setLogs([]);
    setIsRunning(true);
    return runId;
  }, [order]);

  /** Request trả về: bù sự kiện socket còn thiếu, đánh dấu bước không chạy tới là bỏ qua. */
  const finish = useCallback(
    async (events: DevFlowEvent[], ok: boolean) => {
      const missing = events.slice(receivedRef.current);
      const replayAll = receivedRef.current === 0;
      for (const event of missing) {
        apply(event);
        if (replayAll) {
          await new Promise((resolve) => setTimeout(resolve, REPLAY_GAP_MS));
        }
      }
      receivedRef.current = events.length;
      setSteps((current) => {
        const next = { ...current };
        for (const step of order) {
          const state = next[step];
          if (state.status === 'pending' || (state.status === 'running' && ok)) {
            next[step] = { ...state, status: 'skipped' };
          }
        }
        return next;
      });
      setIsRunning(false);
    },
    [apply, order],
  );

  /** Lỗi mạng/HTTP (không có response hợp lệ) - dừng tiến trình và ghi 1 dòng log lỗi. */
  const abort = useCallback((message: string) => {
    logSeq.current += 1;
    const line: LogLine = {
      id: logSeq.current,
      at: new Date().toISOString(),
      level: 'error',
      step: null,
      message,
    };
    setLogs((current) => [...current, line]);
    setSteps((current) => {
      const next = { ...current };
      for (const [step, state] of Object.entries(next) as [FlowStep, StepState][]) {
        if (state.status === 'running') next[step] = { ...state, status: 'error', endedAt: Date.now() };
      }
      return next;
    });
    setIsRunning(false);
  }, []);

  return { steps, logs, isRunning, connected, begin, finish, abort };
}
