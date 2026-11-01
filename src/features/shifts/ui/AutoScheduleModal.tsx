import { useMemo, useState } from 'react';
import { Button } from '@shared/ui/Button';
import { ErrorBanner } from '@shared/ui/Chip';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { Icon } from '@shared/ui/layout';
import { Modal } from '@shared/ui/Overlay';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatIsoDate, formatRange } from '@shared/utils/date-range.utils';
import type { AdminUserItem, AutoScheduleResult } from '@shared/models/admin.model';
import { defaultConfig, isConfigValid, toPayload, type AutoScheduleConfig } from '../libs/auto-schedule';
import { shiftConflict, toDraft, toProposals, type DraftShift, type OpenSlot } from '../libs/schedule-draft';
import { isOnLeave, useApprovedLeaves } from '../libs/use-guard-leaves';
import { useAutoSchedule } from '../libs/use-shifts';
import { AutoScheduleForm } from './AutoScheduleForm';
import { AutoSchedulePreview } from './AutoSchedulePreview';

interface AutoScheduleModalProps {
  guards: AdminUserItem[];
  onClose: () => void;
  /** Áp dụng xong thì lịch nhảy tới kỳ vừa xếp để thấy kết quả ngay */
  onApplied: (from: string) => void;
}

// ============================================================
// AutoScheduleModal - cấu hình → chạy tối ưu → xem và sửa phương án → áp dụng. Chỉ bước cuối mới
// ghi lịch. Thiếu người thì hỏi có chia đều không: nới ràng buộc phải do admin chủ động đồng ý.
// Trang chỉ mount modal khi mở nên mỗi lần mở là một cấu hình mới.
// ============================================================
export function AutoScheduleModal({ guards, onClose, onApplied }: AutoScheduleModalProps) {
  const { preview, apply } = useAutoSchedule();
  const [config, setConfig] = useState<AutoScheduleConfig>(() => defaultConfig(guards.map((g) => g.id)));
  const [result, setResult] = useState<AutoScheduleResult | null>(null);
  const [shifts, setShifts] = useState<DraftShift[]>([]);
  const [edits, setEdits] = useState(0);
  const [editError, setEditError] = useState<string | null>(null);
  const [fairShare, setFairShare] = useState(false);
  const [askFairShare, setAskFairShare] = useState(false);
  const [confirmRerun, setConfirmRerun] = useState(false);

  const approved = useApprovedLeaves(config.from, config.to).data;
  const isOff = (guardId: number, date: string) =>
    config.leaves.some((leave) => leave.guardId === guardId && leave.date === date) ||
    (approved ?? []).some((leave) => leave.guard.id === guardId && isOnLeave(date, leave));

  const rules = useMemo(
    () => ({ minRestHours: config.minRestHours, maxHoursPerWeek: config.maxHoursPerWeek }),
    [config.minRestHours, config.maxHoursPerWeek],
  );

  const reset = (next: AutoScheduleResult) => {
    setResult(next);
    setShifts(toDraft(next));
    setEdits(0);
    setEditError(null);
  };

  const run = (share: boolean) => {
    apply.reset();
    setConfirmRerun(false);
    preview.mutate(
      { ...toPayload(config), fairShare: share },
      {
        onSuccess: (next) => {
          reset(next);
          setFairShare(share);
          setAskFairShare(!share && next.optimized.unfilled > 0);
        },
        onError: () => setAskFairShare(false),
      },
    );
  };

  const backToConfig = () => {
    setResult(null);
    setFairShare(false);
    setEditError(null);
  };

  const commit = (next: DraftShift[]) => {
    setShifts(next);
    setEdits((count) => count + 1);
    setEditError(null);
  };

  const conflictOf = (candidate: { guardId: number; date: string; startTime: string; endTime: string }, ignoreKey?: number) =>
    shiftConflict(candidate, [...(result?.kept ?? []), ...shifts.filter((s) => s.key !== ignoreKey)], isOff);

  const moveShift = (key: number, guardId: number, date: string) => {
    const shift = shifts.find((s) => s.key === key);
    if (!shift || (shift.guardId === guardId && shift.date === date)) return;
    const conflict = conflictOf({ ...shift, guardId, date }, key);
    if (conflict) setEditError(conflict);
    else commit(shifts.map((s) => (s.key === key ? { ...s, guardId, date } : s)));
  };

  const fillSlot = (slot: OpenSlot, guardId: number, date: string) => {
    if (date !== slot.date) {
      setEditError(`Ca ${slot.label} thuộc ngày ${formatIsoDate(slot.date)}, hãy thả vào cột ngày đó`);
      return;
    }
    const { date: slotDate, startTime, endTime, location, label } = slot;
    const shift = { guardId, date: slotDate, startTime, endTime, location, label };
    const conflict = conflictOf(shift);
    if (conflict) setEditError(conflict);
    else commit([...shifts, { ...shift, key: Math.max(-1, ...shifts.map((s) => s.key)) + 1 }]);
  };

  const submit = () => {
    if (!result) return;
    apply.mutate(
      { from: result.from, to: result.to, shifts: toProposals(shifts), replaceExisting: config.replaceExisting },
      { onSuccess: () => onApplied(result.from) },
    );
  };

  const busy = preview.isPending || apply.isPending;
  const error = preview.error ?? apply.error;
  const missing = result?.optimized.unfilled ?? 0;

  return (
    <Modal
      open
      width="xl"
      onClose={onClose}
      title={result ? 'Phương án xếp ca' : 'Xếp lịch tự động'}
      subtitle={result ? formatRange(result) : undefined}
      footer={
        result ? (
          <>
            <Button variant="neutral" className="mr-auto" onClick={backToConfig} disabled={busy}>
              Đổi cấu hình
            </Button>
            {edits > 0 && (
              <Button variant="neutral" onClick={() => reset(result)} disabled={busy}>
                Hoàn tác
              </Button>
            )}
            <Button
              variant="secondary"
              leftIcon={<Icon name="refresh" size={15} />}
              onClick={() => (edits > 0 ? setConfirmRerun(true) : run(fairShare))}
              isLoading={preview.isPending}
              disabled={apply.isPending}
            >
              Chạy lại
            </Button>
            <Button onClick={submit} isLoading={apply.isPending} disabled={preview.isPending || shifts.length === 0}>
              Áp dụng {shifts.length} ca
            </Button>
          </>
        ) : (
          <>
            <Button variant="neutral" onClick={onClose} disabled={busy}>
              Hủy
            </Button>
            <Button leftIcon={<Icon name="play" size={15} />} onClick={() => run(false)} isLoading={preview.isPending} disabled={!isConfigValid(config)}>
              Chạy tối ưu
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBanner message={error ? resolveApiErrorMessage(error) : editError} />
        {result ? (
          <AutoSchedulePreview
            result={result}
            shifts={shifts}
            edits={edits}
            rules={rules}
            fairShare={fairShare}
            isOff={isOff}
            onMove={moveShift}
            onRemove={(key) => commit(shifts.filter((s) => s.key !== key))}
            onFill={fillSlot}
          />
        ) : (
          <AutoScheduleForm config={config} guards={guards} onChange={(patch) => setConfig((c) => ({ ...c, ...patch }))} />
        )}
      </div>

      <ConfirmDialog
        open={askFairShare}
        title="Thiếu người trực"
        message={`Còn ${missing} lượt ca chưa có người với ${result?.guards.length ?? 0} bảo vệ đã chọn. Bạn có muốn chia đều các ca này cho số bảo vệ hiện có không? Mỗi người sẽ trực nhiều hơn giới hạn đã đặt.`}
        confirmLabel="Chia đều ca"
        cancelLabel="Giữ nguyên"
        isConfirming={preview.isPending}
        onConfirm={() => run(true)}
        onCancel={() => setAskFairShare(false)}
      />
      <ConfirmDialog
        open={confirmRerun}
        title="Chạy lại phương án?"
        message={`${edits} chỉnh sửa tay sẽ bị bỏ.`}
        confirmLabel="Chạy lại"
        onConfirm={() => run(fairShare)}
        onCancel={() => setConfirmRerun(false)}
      />
    </Modal>
  );
}
