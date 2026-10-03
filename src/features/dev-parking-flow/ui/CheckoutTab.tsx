import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Icon, Panel } from '@shared/ui/layout';
import { Modal } from '@shared/ui/Overlay';
import { Chip } from '@shared/ui/Chip';
import { Field, TextInput } from '@shared/ui/form/fields';
import { devFlowService } from '@shared/services/dev-flow.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime, formatDuration, formatMoney } from '@shared/utils/format.utils';
import type { DevAccountOverview, DevCheckoutResult, FlowStep } from '@shared/models/dev-flow.model';
import { isOvernightStay, usePricingRule } from '../libs/use-dev-account';
import { useFlowRun } from '../libs/use-flow-run';
import { exitPresets, fromInputValue, toInputValue } from '../libs/flow-time';
import { FlowConsole } from './FlowConsole';
import { FlowProgress, type FlowStepDef } from '@shared/ui/flow';
import { PlateImagePicker } from './PlateImagePicker';
import { ResultRow, RunButton } from './flow-parts';
import { PAYMENT_METHOD } from '../libs/flow-labels';

const STEPS: FlowStepDef<FlowStep>[] = [
  { step: 'SESSION', label: 'Tìm phiên đang gửi', icon: 'search' },
  { step: 'AI', label: 'Nhận diện biển số (AI)', icon: 'scan' },
  { step: 'MATCH', label: 'Khớp biển lúc vào', icon: 'car' },
  { step: 'PRICING', label: 'Tính phí (lượt + qua đêm)', icon: 'chart' },
  { step: 'PACKAGE', label: 'Kiểm tra gói tháng', icon: 'ticket' },
  { step: 'PAYMENT', label: 'Thanh toán', icon: 'wallet' },
  { step: 'SAVE', label: 'Đóng phiên gửi xe', icon: 'exit' },
  { step: 'REPUTATION', label: 'Điểm uy tín', icon: 'shield' },
  { step: 'NOTIFY', label: 'Thông báo cho chủ xe', icon: 'bell' },
];
const ORDER: FlowStep[] = STEPS.map((def) => def.step);

// ============================================================
// Tab Check-out: chọn giờ ra giả lập để test tính phí (3.000đ/lượt, qua 0h thì +phạt và trừ
// điểm), chọn ảnh biển số rồi chạy đúng luồng ra bãi của hệ thống.
// ============================================================
export function CheckoutTab({ overview, onDone }: { overview: DevAccountOverview; onDone: () => void }) {
  const session = overview.currentSession;
  const entry = useMemo(() => (session ? new Date(session.entryTime) : new Date()), [session]);
  const [image, setImage] = useState<File | null>(null);
  const [exitTime, setExitTime] = useState(() => toInputValue(new Date(Math.max(Date.now(), entry.getTime() + 60_000))));
  const [result, setResult] = useState<DevCheckoutResult | null>(null);
  const [showResult, setShowResult] = useState(false);
  const run = useFlowRun(ORDER);
  const pricing = usePricingRule();

  const exit = fromInputValue(exitTime);
  const invalidExit = !exit || exit <= entry;

  // Xem trước theo đúng luật BE: gói miễn phí lượt, phạt qua đêm vẫn thu
  const preview = useMemo(() => {
    if (!exit || invalidExit || !pricing.data) return null;
    const overnight = isOvernightStay(entry, exit);
    const covered = !!overview.activePackage;
    const base = covered ? 0 : pricing.data.baseFee;
    const penalty = overnight ? pricing.data.overnightPenalty : 0;
    const total = base + penalty;
    const balance = Number(overview.wallet.balance);
    return { overnight, covered, base, penalty, total, enough: balance >= total };
  }, [exit, invalidExit, entry, pricing.data, overview.activePackage, overview.wallet.balance]);

  const start = async () => {
    if (!image || !exit || invalidExit) return;
    const runId = run.begin();
    setResult(null);
    try {
      const response = await devFlowService.checkout({
        userId: overview.user.id,
        runId,
        exitTime: exit.toISOString(),
        image,
      });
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
        <Panel title="Dữ liệu ra bãi" icon="exit">
          <div className="flex flex-col gap-4">
            {session ? (
              <div className="flex items-center gap-3 rounded-xl border border-subtle bg-page px-3.5 py-3">
                <Icon name="car" size={18} className="shrink-0 text-brand" />
                <div className="min-w-0 flex-1 text-sm">
                  <span className="font-mono font-bold text-main">{session.entryPlate}</span>
                  <span className="text-muted"> · vào lúc {formatDateTime(session.entryTime)}</span>
                </div>
                <Chip tone="success" dot>
                  Trong bãi
                </Chip>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-sm text-warning">
                <Icon name="flag" size={16} className="mt-0.5 shrink-0" />
                Tài khoản không có xe nào trong bãi - chạy check-in trước.
              </div>
            )}

            <PlateImagePicker
              file={image}
              onChange={setImage}
              annotatedImage={result?.ok ? result.recognition.annotatedImage : null}
              disabled={run.isRunning}
            />

            <Field
              label="Giờ ra"
              error={exit && invalidExit ? 'Giờ ra phải sau giờ vào' : null}
              hint="Xe còn trong bãi lúc 0h (khác ngày với giờ vào) sẽ bị phạt qua đêm và trừ điểm uy tín."
            >
              <TextInput
                type="datetime-local"
                value={exitTime}
                disabled={run.isRunning}
                invalid={!!exit && invalidExit}
                onChange={(event) => setExitTime(event.target.value)}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {exitPresets(entry).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={run.isRunning}
                    onClick={() => setExitTime(toInputValue(preset.value))}
                    className={clsx(
                      'rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                      exitTime === toInputValue(preset.value)
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-subtle text-muted hover:border-strong hover:text-main',
                    )}
                  >
                    {preset.label} <span className="font-normal opacity-70">· {preset.hint}</span>
                  </button>
                ))}
              </div>
            </Field>

            {preview && (
              <div
                className={clsx(
                  'rounded-xl border p-3.5',
                  preview.overnight ? 'border-warning/40 bg-warning/10' : 'border-subtle bg-page',
                )}
              >
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-main">
                  <Icon name="chart" size={15} />
                  Dự kiến
                  {exit && <span className="font-normal text-muted">· gửi {formatDuration(Math.round((exit.getTime() - entry.getTime()) / 60_000))}</span>}
                  {preview.overnight && (
                    <Chip tone="warning" dot>
                      Qua đêm
                    </Chip>
                  )}
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <dt className="text-muted">Phí lượt</dt>
                  <dd className="text-right tabular-nums text-main">
                    {preview.covered ? 'Miễn (gói tháng)' : formatMoney(preview.base)}
                  </dd>
                  <dt className="text-muted">Phạt qua đêm</dt>
                  <dd className={clsx('text-right tabular-nums', preview.penalty ? 'text-warning' : 'text-main')}>
                    {formatMoney(preview.penalty)}
                  </dd>
                  <dt className="font-semibold text-main">Tổng thu</dt>
                  <dd className="text-right text-base font-extrabold tabular-nums text-main">{formatMoney(preview.total)}</dd>
                </dl>
                {preview.total > 0 && !preview.enough && (
                  <p className="mt-2 text-xs text-warning">Ví không đủ ({formatMoney(overview.wallet.balance)}) - sẽ ghi nợ.</p>
                )}
                {preview.overnight && <p className="mt-2 text-xs text-warning">Sẽ trừ 3 điểm uy tín (vi phạm mức 1).</p>}
              </div>
            )}

            <RunButton
              icon="exit"
              label="Chạy thử check-out"
              runningLabel="Đang check-out…"
              isRunning={run.isRunning}
              disabled={!session || !image || invalidExit}
              onClick={() => void start()}
            />
          </div>
        </Panel>
        <FlowConsole logs={run.logs} isRunning={run.isRunning} />
      </div>

      <FlowProgress
        title="Tiến trình check-out"
        defs={STEPS}
        steps={run.steps}
        isRunning={run.isRunning}
        connected={run.connected}
      />

      <Modal
        open={showResult && !!result}
        onClose={() => setShowResult(false)}
        title={result?.ok ? 'Check-out thành công' : 'Check-out thất bại'}
        subtitle={result?.ok ? 'Chi tiết tính phí và thanh toán của lượt này.' : 'Luồng dừng giữa chừng - xem chi tiết bước lỗi.'}
      >
        {result && <CheckoutResult result={result} />}
      </Modal>
    </div>
  );
}

function CheckoutResult({ result }: { result: DevCheckoutResult }) {
  if (!result.ok) {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-danger/10 p-4 text-sm text-danger">
        <Icon name="close" size={18} className="mt-0.5 shrink-0" />
        {result.error}
      </div>
    );
  }
  const method = PAYMENT_METHOD[result.paymentMethod];
  const walletChange = Number(result.wallet.after) - Number(result.wallet.before);
  return (
    <div className="flex flex-col gap-4">
      <div
        className={clsx(
          'flex items-center gap-3 rounded-xl p-4',
          result.paymentMethod === 'WALLET_DEBT' ? 'bg-warning/10' : 'bg-success/10',
        )}
      >
        <span
          className={clsx(
            'grid h-10 w-10 place-items-center rounded-full text-on-ink',
            result.paymentMethod === 'WALLET_DEBT' ? 'bg-warning' : 'bg-success',
          )}
        >
          <Icon name="check" size={20} strokeWidth={2.4} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xl font-extrabold tracking-wide text-main">{result.recognition.plate}</p>
          <p className="text-xs text-muted">
            Gửi {formatDuration(result.session.durationMinutes)} · ra lúc {formatDateTime(result.session.exitTime)}
          </p>
        </div>
        <Chip tone={method.tone}>{method.label}</Chip>
      </div>

      <dl className="divide-y divide-subtle">
        <ResultRow
          label="Phí lượt"
          value={result.coveredByPackage ? `Miễn (gói tháng) · ${formatMoney(result.charge.baseFee)}` : formatMoney(result.charge.baseFee)}
        />
        <ResultRow
          label="Phạt qua đêm"
          value={
            result.charge.isOvernight ? (
              <span className="text-warning">{formatMoney(result.charge.overnightPenalty)}</span>
            ) : (
              'Không'
            )
          }
        />
        <ResultRow label="Tổng thu" value={formatMoney(result.fee)} strong />
        <ResultRow
          label="Ví"
          value={
            <span className="tabular-nums">
              {formatMoney(result.wallet.before)} → {formatMoney(result.wallet.after)}
              {walletChange !== 0 && <span className="ml-1.5 text-danger">({formatMoney(walletChange)})</span>}
            </span>
          }
        />
        {result.paymentMethod === 'WALLET_DEBT' && (
          <ResultRow label="Nợ phí" value={<span className="text-warning">{formatMoney(result.fee)} - chưa trừ ví</span>} />
        )}
        <ResultRow
          label="Điểm uy tín"
          value={
            result.reputationPenalty ? (
              <span className="text-danger">
                {result.reputationPenalty.pointsBefore} → {result.reputationPenalty.pointsAfter} ({result.reputationPenalty.points})
              </span>
            ) : (
              'Không đổi'
            )
          }
        />
      </dl>
    </div>
  );
}
