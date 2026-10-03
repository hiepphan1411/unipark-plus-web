import type { IconName } from '../layout';
import type { FlowStepStatus } from '@shared/models/dev-flow.model';

/** Trạng thái hiển thị của 1 bước - dựng từ sự kiện tiến trình của BE (FlowTrace). */
export interface StepState {
  status: FlowStepStatus;
  message: string | null;
  startedAt: number | null;
  endedAt: number | null;
}

/** `step` là khoá bất kỳ của luồng đang vẽ (bước gửi xe, bước nạp tiền...). */
export interface FlowStepDef<K extends string = string> {
  step: K;
  label: string;
  icon: IconName;
}

export const EMPTY_STEP: StepState = { status: 'pending', message: null, startedAt: null, endedAt: null };
