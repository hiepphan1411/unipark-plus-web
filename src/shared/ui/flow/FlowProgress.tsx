import { clsx } from 'clsx';
import { Icon, Panel } from '../layout';
import type { IconName } from '../layout';
import type { FlowStepStatus } from '@shared/models/dev-flow.model';
import { EMPTY_STEP, type FlowStepDef, type StepState } from './flow-step';

const NODE: Record<FlowStepStatus, string> = {
  pending: 'bg-accent text-muted',
  running: 'bg-brand-soft text-brand ring-4 ring-brand/12',
  success: 'bg-success text-white',
  warn: 'bg-warning text-white',
  error: 'bg-danger text-white',
  skipped: 'bg-accent text-faint',
};

const DONE: FlowStepStatus[] = ['success', 'warn', 'error', 'skipped'];

function nodeIcon(state: StepState, fallback: IconName): IconName {
  if (state.status === 'success') return 'check';
  if (state.status === 'error') return 'close';
  if (state.status === 'running') return 'refresh';
  return fallback;
}

function duration(state: StepState): string | null {
  if (state.startedAt === null || state.endedAt === null) return null;
  const ms = state.endedAt - state.startedAt;
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

interface FlowProgressProps {
  title: string;
  defs: FlowStepDef[];
  steps: Record<string, StepState>;
  isRunning: boolean;
  connected: boolean;
  /** Bản gọn để nhúng vào khung có sẵn (màn giám sát cổng): bỏ Panel, thu nhỏ timeline. */
  compact?: boolean;
  /** Nhãn khi luồng chạy xong mà không lỗi - mặc định "Hoàn tất". */
  doneLabel?: string;
}

// ============================================================
// Tiến trình từng bước của 1 lượt vào/ra: thanh phần trăm ở đầu + timeline dọc. Đường nối giữa
// các bước tô dần theo bước đã xong để nhìn là biết luồng đang dừng ở đâu. Dùng chung cho trang
// test luồng (dev) và màn giám sát cổng thật.
// ============================================================
export function FlowProgress({
  title,
  defs,
  steps,
  isRunning,
  connected,
  compact = false,
  doneLabel = 'Hoàn tất',
}: FlowProgressProps) {
  const stateOf = (step: string) => steps[step] ?? EMPTY_STEP;
  const doneCount = defs.filter((def) => DONE.includes(stateOf(def.step).status)).length;
  const failed = defs.find((def) => stateOf(def.step).status === 'error');
  const started = defs.some((def) => stateOf(def.step).status !== 'pending');
  const percent = Math.round((doneCount / defs.length) * 100);

  const summary = failed
    ? { text: `Dừng ở "${failed.label}"`, className: 'bg-danger/12 text-danger' }
    : isRunning
      ? { text: 'Đang xử lý…', className: 'bg-brand-soft text-brand' }
      : started
        ? { text: doneLabel, className: 'bg-success/15 text-success' }
        : { text: 'Chưa chạy', className: 'bg-accent text-muted' };

  const status = (
    <div className="ml-auto flex items-center gap-2">
      <span
        title={connected ? 'Đang nhận tiến trình realtime' : 'Mất kết nối realtime'}
        className={clsx('h-2 w-2 rounded-full', connected ? 'animate-status-pulse bg-success' : 'bg-faint')}
      />
      <span className={clsx('rounded-full px-[9px] py-[3px] text-[12px] font-semibold', summary.className)}>
        {summary.text}
      </span>
    </div>
  );

  const body = (
    <>
      <div className={compact ? 'mb-3.5' : 'mb-5'}>
        <div className="mb-2 flex justify-between text-[12.5px] font-medium text-muted">
          <span>
            {doneCount}/{defs.length} bước
          </span>
          <span className="tabular-nums">{percent}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-main/[0.08]">
          <div
            style={{ width: `${percent}%` }}
            className={clsx(
              'h-full rounded-full transition-[width] duration-500 ease-expo',
              failed ? 'bg-danger' : 'bg-brand',
              isRunning && 'animate-pulse',
            )}
          />
        </div>
      </div>

      <ol className="flex flex-col">
        {defs.map((def, index) => {
          const state = stateOf(def.step);
          const isLast = index === defs.length - 1;
          const took = duration(state);
          const filled = DONE.includes(state.status) && state.status !== 'skipped';
          return (
            <li key={def.step} className={clsx('flex', compact ? 'gap-3' : 'gap-3.5')}>
              <div className="flex flex-col items-center">
                <span
                  className={clsx(
                    'grid shrink-0 place-items-center rounded-full transition-all duration-300 ease-expo',
                    compact ? 'h-7 w-7' : 'h-9 w-9',
                    NODE[state.status],
                  )}
                >
                  {state.status === 'warn' ? (
                    <span className="text-sm font-extrabold">!</span>
                  ) : (
                    <Icon
                      name={nodeIcon(state, def.icon)}
                      size={compact ? 13 : 16}
                      strokeWidth={2.2}
                      className={clsx(state.status === 'running' && 'animate-spin')}
                    />
                  )}
                </span>
                {!isLast && (
                  <span className="relative my-1 w-0.5 flex-1 overflow-hidden rounded-full bg-main/[0.08]">
                    <span
                      className={clsx(
                        'absolute inset-x-0 top-0 rounded-full transition-[height] duration-500 ease-expo',
                        state.status === 'error' ? 'bg-danger' : 'bg-success',
                        filled ? 'h-full' : 'h-0',
                      )}
                    />
                  </span>
                )}
              </div>

              <div className={clsx('min-w-0 flex-1', isLast ? 'pb-1' : compact ? 'pb-2.5' : 'pb-4')}>
                <div className={clsx('flex items-center gap-2', compact ? 'pt-1' : 'pt-1.5')}>
                  <span
                    className={clsx(
                      'font-semibold tracking-[-.01em]',
                      compact ? 'text-[14px]' : 'text-[15px]',
                      state.status === 'pending' || state.status === 'skipped' ? 'text-muted' : 'text-main',
                    )}
                  >
                    {def.label}
                  </span>
                  {state.status === 'skipped' && (
                    <span className="rounded-full bg-accent px-2 py-px text-[11.5px] font-semibold text-muted">Bỏ qua</span>
                  )}
                  {took && (
                    <span className="ml-auto rounded-full bg-accent px-2 py-0.5 font-mono text-[11px] text-muted tabular-nums">
                      {took}
                    </span>
                  )}
                </div>
                {state.message && state.status !== 'skipped' && (
                  <p
                    className={clsx(
                      'mt-0.5 text-[13px] leading-snug text-pretty',
                      state.status === 'error'
                        ? 'text-danger'
                        : state.status === 'warn'
                          ? 'text-warning'
                          : 'text-muted',
                    )}
                  >
                    {state.message}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );

  if (compact) {
    return (
      <div className="rounded-[20px] bg-main/[0.035] p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="text-[15px] font-semibold tracking-[-.01em] text-main">{title}</span>
          {status}
        </div>
        {body}
      </div>
    );
  }

  return (
    <Panel title={title} aside={status}>
      {body}
    </Panel>
  );
}
