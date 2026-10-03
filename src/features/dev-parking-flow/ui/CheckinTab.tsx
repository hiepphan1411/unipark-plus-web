import { useState } from 'react';
import { clsx } from 'clsx';
import { Icon, Panel } from '@shared/ui/layout';
import { Modal } from '@shared/ui/Overlay';
import { Field, TextInput } from '@shared/ui/form/fields';
import { devFlowService } from '@shared/services/dev-flow.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime } from '@shared/utils/format.utils';
import type { DevAccountOverview, DevCheckinResult, FlowStep } from '@shared/models/dev-flow.model';
import { useFlowRun } from '../libs/use-flow-run';
import { fromInputValue, toInputValue } from '../libs/flow-time';
import { FlowConsole } from './FlowConsole';
import { FlowProgress, type FlowStepDef } from '@shared/ui/flow';
import { PlateImagePicker } from './PlateImagePicker';
import { ResultRow, RunButton } from './flow-parts';

const STEPS: FlowStepDef<FlowStep>[] = [
  { step: 'AI', label: 'Nhận diện biển số (AI)', icon: 'scan' },
  { step: 'MATCH', label: 'Khớp xe đã đăng ký', icon: 'car' },
  { step: 'SESSION', label: 'Kiểm tra phiên đang mở', icon: 'search' },
  { step: 'SAVE', label: 'Mở phiên gửi xe', icon: 'enter' },
  { step: 'NOTIFY', label: 'Thông báo cho chủ xe', icon: 'bell' },
];
const ORDER: FlowStep[] = STEPS.map((def) => def.step);

// ============================================================
// Tab Check-in: chọn ảnh biển số (+ giờ vào giả lập) -> chạy đúng luồng vào bãi của hệ thống,
// xem tiến trình từng bước + log realtime, kết thúc bằng popup kết quả.
// ============================================================
export function CheckinTab({ overview, onDone }: { overview: DevAccountOverview; onDone: () => void }) {
  const [image, setImage] = useState<File | null>(null);
  const [useNow, setUseNow] = useState(true);
  const [entryTime, setEntryTime] = useState(() => toInputValue(new Date()));
  const [result, setResult] = useState<DevCheckinResult | null>(null);
  const [showResult, setShowResult] = useState(false);
  const run = useFlowRun(ORDER);

  const blocked = overview.currentSession
    ? `Tài khoản đang có xe ${overview.currentSession.entryPlate} trong bãi - check-out trước khi test check-in.`
    : overview.vehicles.length === 0
      ? 'Tài khoản chưa đăng ký xe nào - luồng sẽ dừng ở bước khớp xe.'
      : null;

  const start = async () => {
    if (!image) return;
    const runId = run.begin();
    setResult(null);
    try {
      const entry = useNow ? undefined : fromInputValue(entryTime)?.toISOString();
      const response = await devFlowService.checkin({ userId: overview.user.id, runId, entryTime: entry, image });
      await run.finish(response.events, response.ok);
      setResult(response);
      setShowResult(true);
      onDone();
    } catch (err) {
      run.abort(resolveApiErrorMessage(err));
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex min-w-0 flex-col gap-5">
        <Panel title="Dữ liệu vào bãi" icon="enter">
          <div className="flex flex-col gap-4">
            {blocked && (
              <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-sm text-warning">
                <Icon name="flag" size={16} className="mt-0.5 shrink-0" />
                {blocked}
              </div>
            )}

            <PlateImagePicker
              file={image}
              onChange={setImage}
              annotatedImage={result?.ok ? result.recognition.annotatedImage : null}
              disabled={run.isRunning}
            />

            <Field label="Giờ vào" hint="Chọn giờ trong quá khứ để test gửi qua đêm (vd hôm qua 20:00).">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-body">
                  <input
                    type="checkbox"
                    checked={useNow}
                    onChange={(event) => setUseNow(event.target.checked)}
                    className="h-4 w-4 accent-brand"
                  />
                  Dùng giờ hiện tại
                </label>
                <TextInput
                  type="datetime-local"
                  value={entryTime}
                  disabled={useNow || run.isRunning}
                  onChange={(event) => setEntryTime(event.target.value)}
                  className="w-auto"
                />
              </div>
            </Field>

            {overview.vehicles.length > 0 && (
              <p className="text-xs text-muted">
                Xe hợp lệ của tài khoản:{' '}
                {overview.vehicles.map((vehicle) => (
                  <span key={vehicle.id} className="mr-1.5 font-mono font-semibold text-main">
                    {vehicle.plate}
                  </span>
                ))}
              </p>
            )}

            <RunButton
              icon="enter"
              label="Chạy thử check-in"
              runningLabel="Đang check-in…"
              isRunning={run.isRunning}
              disabled={!image || !!overview.currentSession}
              onClick={() => void start()}
            />
          </div>
        </Panel>
        <FlowConsole logs={run.logs} isRunning={run.isRunning} />
      </div>

      <FlowProgress
        title="Tiến trình check-in"
        defs={STEPS}
        steps={run.steps}
        isRunning={run.isRunning}
        connected={run.connected}
      />

      <Modal
        open={showResult && !!result}
        onClose={() => setShowResult(false)}
        title={result?.ok ? 'Check-in thành công' : 'Check-in thất bại'}
        subtitle={result?.ok ? 'Xe đã vào bãi, phí sẽ tính lúc ra.' : 'Luồng dừng giữa chừng - xem chi tiết bước lỗi.'}
      >
        {result && <CheckinResult result={result} />}
      </Modal>
    </div>
  );
}

function CheckinResult({ result }: { result: DevCheckinResult }) {
  if (!result.ok) {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-danger/10 p-4 text-sm text-danger">
        <Icon name="close" size={18} className="mt-0.5 shrink-0" />
        {result.error}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 rounded-xl bg-success/10 p-4">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-success text-on-ink">
          <Icon name="check" size={20} strokeWidth={2.4} />
        </span>
        <div>
          <p className="font-mono text-xl font-extrabold tracking-wide text-main">{result.recognition.plate}</p>
          <p className="text-xs text-muted">AI tin cậy {(result.recognition.confidence * 100).toFixed(0)}%</p>
        </div>
      </div>
      <dl className="divide-y divide-subtle">
        <ResultRow label="Mã phiên" value={`#${result.session.id}`} />
        <ResultRow label="Giờ vào" value={formatDateTime(result.session.entryTime)} />
        <ResultRow label="Trừ tiền" value="Không - chỉ tính khi ra bãi" />
        <ResultRow
          label="Thông báo"
          value={<span className={clsx('font-semibold text-success')}>Đã gửi "Xe đã vào bãi"</span>}
        />
      </dl>
    </div>
  );
}
