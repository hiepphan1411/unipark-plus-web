import { useEffect, useState } from 'react';
import { Button } from '@shared/ui/Button';
import { ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { Modal } from '@shared/ui/Overlay';
import { Field, Select, TextInput, Textarea } from '@shared/ui/form/fields';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { addDays, formatIsoDate } from '@shared/utils/date-range.utils';
import type { AdminUserItem, Shift, ShiftKind } from '@shared/models/admin.model';
import { useShiftMutations } from '../libs/use-shifts';

export type ShiftDraft = { shift?: Shift; guardId?: number; date?: string };

// Ca mẫu hay dùng - bấm để điền nhanh giờ
const PRESETS = [
  { label: 'Sáng 06-14', start: '06:00', end: '14:00' },
  { label: 'Chiều 14-22', start: '14:00', end: '22:00' },
  { label: 'Đêm 22-06', start: '22:00', end: '06:00' },
];

interface ShiftFormModalProps {
  draft: ShiftDraft | null;
  guards: AdminUserItem[];
  onClose: () => void;
}

// ============================================================
// ShiftFormModal - xếp ca mới (có lặp hằng tuần) hoặc sửa/xóa ca có sẵn
// ============================================================
export function ShiftFormModal({ draft, guards, onClose }: ShiftFormModalProps) {
  const { create, update, remove } = useShiftMutations();
  const existing = draft?.shift ?? null;
  const [guardId, setGuardId] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('14:00');
  const [kind, setKind] = useState<ShiftKind>('REGULAR');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [repeatWeeks, setRepeatWeeks] = useState('0');

  useEffect(() => {
    if (!draft) return;
    setGuardId(String(existing?.guard.id ?? draft.guardId ?? guards[0]?.id ?? ''));
    setDate(existing?.date ?? draft.date ?? '');
    setStartTime(existing?.startTime ?? '06:00');
    setEndTime(existing?.endTime ?? '14:00');
    setKind(existing?.kind ?? 'REGULAR');
    setLocation(existing?.location ?? '');
    setNote(existing?.note ?? '');
    setRepeatWeeks('0');
    create.reset();
    update.reset();
    remove.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const weeks = Number(repeatWeeks);
  const overnight = endTime <= startTime;
  const valid = guardId && date && startTime && endTime && startTime !== endTime;
  const mutation = existing ? update : create;
  const error = [create, update, remove].find((m) => m.isError)?.error;

  const submit = () => {
    const payload = {
      guardId: Number(guardId),
      date,
      startTime,
      endTime,
      kind,
      location: location.trim(),
      note: note.trim(),
    };
    if (existing) update.mutate({ id: existing.id, payload }, { onSuccess: onClose });
    else create.mutate({ ...payload, repeatWeeklyUntil: weeks > 0 ? addDays(date, weeks * 7) : undefined }, { onSuccess: onClose });
  };

  return (
    <Modal
      open={draft !== null}
      onClose={onClose}
      title={existing ? 'Sửa ca trực' : 'Xếp ca trực'}
      subtitle={date ? formatIsoDate(date) : undefined}
      footer={
        <>
          {existing && (
            <Button
              variant="danger"
              className="mr-auto"
              isLoading={remove.isPending}
              onClick={() => remove.mutate(existing.id, { onSuccess: onClose })}
            >
              Xóa ca
            </Button>
          )}
          <Button variant="neutral" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button onClick={submit} isLoading={mutation.isPending} disabled={!valid}>
            {existing ? 'Lưu' : weeks > 0 ? `Xếp ${weeks + 1} ca` : 'Xếp ca'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBanner message={error ? resolveApiErrorMessage(error) : null} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Bảo vệ" required htmlFor="sh-guard">
            <Select id="sh-guard" value={guardId} onChange={(e) => setGuardId(e.target.value)}>
              {guards.length === 0 && <option value="">Chưa có tài khoản bảo vệ</option>}
              {guards.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.fullName ?? g.email}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ngày" required htmlFor="sh-date">
            <TextInput id="sh-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => (setStartTime(p.start), setEndTime(p.end))}
              className="rounded-full bg-accent px-3 py-1.5 text-[13px] font-semibold text-main transition-colors hover:bg-brand-soft hover:text-brand"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Bắt đầu" required htmlFor="sh-start">
            <TextInput id="sh-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </Field>
          <Field label="Kết thúc" required htmlFor="sh-end" hint={overnight && startTime !== endTime ? 'Ca qua đêm - kết thúc sáng hôm sau' : undefined}>
            <TextInput id="sh-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Loại ca">
            <SegmentedControl
              value={kind}
              onChange={setKind}
              options={[
                { value: 'REGULAR', label: 'Ca thường' },
                { value: 'EXTRA', label: 'Đột xuất' },
              ]}
            />
          </Field>
          <Field label="Vị trí trực" htmlFor="sh-loc">
            <TextInput id="sh-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Cổng A" />
          </Field>
        </div>

        {!existing && (
          <Field label="Lặp lại hằng tuần" htmlFor="sh-repeat" hint={weeks > 0 && date ? `Tới ${formatIsoDate(addDays(date, weeks * 7))}` : undefined}>
            <Select id="sh-repeat" value={repeatWeeks} onChange={(e) => setRepeatWeeks(e.target.value)}>
              <option value="0">Không lặp</option>
              {[1, 3, 7, 11, 25].map((n) => (
                <option key={n} value={n}>
                  Thêm {n} tuần kế tiếp
                </option>
              ))}
            </Select>
          </Field>
        )}

        <Field label="Ghi chú" htmlFor="sh-note">
          <Textarea id="sh-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
