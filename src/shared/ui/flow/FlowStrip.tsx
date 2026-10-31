import { useState } from 'react';
import { clsx } from 'clsx';
import { Icon } from '../layout';
import type { FlowStepStatus } from '@shared/models/dev-flow.model';
import { FlowProgress } from './FlowProgress';
import { EMPTY_STEP, type FlowStepDef, type StepState } from './flow-step';

const SEGMENT: Record<FlowStepStatus, string> = {
  pending: 'bg-main/[0.08]',
  running: 'animate-pulse bg-brand',
  success: 'bg-success',
  warn: 'bg-warning',
  error: 'bg-danger',
  skipped: 'bg-main/20',
};

interface FlowStripProps {
  title: string;
  defs: FlowStepDef[];
  steps: Record<string, StepState>;
  isRunning: boolean;
  connected: boolean;
  doneLabel: string;
}

// ============================================================
// FlowStrip - tiến trình 1 lượt thu còn 1 dòng để nhường chỗ cho ảnh camera: mỗi bước là 1 đoạn màu
// kèm tên bước hiện tại, bấm để mở timeline đầy đủ khi cần xem chi tiết hoặc lý do dừng.
// ============================================================
export function FlowStrip({ title, defs, steps, isRunning, connected, doneLabel }: FlowStripProps) {
  const [open, setOpen] = useState(false);
  const stateOf = (step: string) => steps[step] ?? EMPTY_STEP;
  const failed = defs.find((def) => stateOf(def.step).status === 'error');
  const running = defs.find((def) => stateOf(def.step).status === 'running');
  const started = defs.some((def) => stateOf(def.step).status !== 'pending');

  const label = failed
    ? `Dừng ở "${failed.label}"`
    : running
      ? running.label
      : isRunning
        ? 'Đang xử lý…'
        : started
          ? doneLabel
          : 'Chưa có lượt nào';

  return (
    <div className="rounded-[16px] bg-main/[0.035]">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`${title}: ${label}`}
        className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left"
      >
        <span className="flex w-[34%] shrink-0 gap-0.5">
          {defs.map((def) => (
            <span key={def.step} className={clsx('h-1.5 min-w-0 flex-1 rounded-full', SEGMENT[stateOf(def.step).status])} />
          ))}
        </span>
        <span className={clsx('min-w-0 flex-1 truncate text-[13.5px] font-medium', failed ? 'text-danger' : 'text-body')}>{label}</span>
        <Icon
          name="chevronDown"
          size={16}
          strokeWidth={2.2}
          className={clsx('shrink-0 text-muted transition-transform duration-200 ease-expo', open && 'rotate-180')}
        />
      </button>
      {open && (
        <div className="px-3.5 pb-3.5">
          <FlowProgress compact title={title} defs={defs} steps={steps} isRunning={isRunning} connected={connected} doneLabel={doneLabel} />
        </div>
      )}
    </div>
  );
}
