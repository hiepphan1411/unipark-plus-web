import { useEffect, useState } from 'react';
import { Button } from '@shared/ui/Button';
import { ErrorBanner } from '@shared/ui/Chip';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { Modal } from '@shared/ui/Overlay';
import { Field, TextInput, Textarea } from '@shared/ui/form/fields';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { AdminRfidCardBatch } from '@shared/models/admin.model';
import { useRfidBatchMutations } from '../libs/use-rfid-issuance';

/** null = đóng, { batch: undefined } = mở đợt mới */
export type BatchDraft = { batch?: AdminRfidCardBatch } | null;

// <input type="datetime-local"> đọc/ghi giờ địa phương dạng YYYY-MM-DDTHH:mm, không có múi giờ
function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function defaultWindow(): { start: string; end: string } {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  const end = new Date(start);
  end.setDate(end.getDate() + 14);
  end.setHours(23, 59, 0, 0);
  return { start: toLocalInput(start.toISOString()), end: toLocalInput(end.toISOString()) };
}

// ============================================================
// BatchFormModal - mở đợt đăng ký mới hoặc sửa/đóng/xoá đợt có sẵn (chỉ Admin)
// ============================================================
export function BatchFormModal({
  draft,
  onClose,
  onDeleted,
}: {
  draft: BatchDraft;
  onClose: () => void;
  onDeleted?: (id: string) => void;
}) {
  const { create, update, close, remove } = useRfidBatchMutations();
  const existing = draft?.batch ?? null;
  const [name, setName] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [capacity, setCapacity] = useState('');
  const [pickupInfo, setPickupInfo] = useState('');
  const [description, setDescription] = useState('');
  const [confirm, setConfirm] = useState<'close' | 'delete' | null>(null);

  useEffect(() => {
    if (!draft) return;
    const fallback = defaultWindow();
    setName(existing?.name ?? '');
    setStartAt(existing ? toLocalInput(existing.registrationStartAt) : fallback.start);
    setEndAt(existing ? toLocalInput(existing.registrationEndAt) : fallback.end);
    setCapacity(existing?.capacity != null ? String(existing.capacity) : '');
    setPickupInfo(existing?.pickupInfo ?? '');
    setDescription(existing?.description ?? '');
    setConfirm(null);
    [create, update, close, remove].forEach((m) => m.reset());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const capacityValue = capacity.trim() ? Number(capacity) : null;
  const capacityInvalid = capacityValue !== null && (!Number.isInteger(capacityValue) || capacityValue < 1);
  const windowInvalid = Boolean(startAt && endAt && endAt <= startAt);
  const valid = name.trim() && startAt && endAt && !windowInvalid && !capacityInvalid;
  const mutation = existing ? update : create;
  const error = [create, update, close, remove].find((m) => m.isError)?.error;
  const taken = existing ? existing.counts.pending + existing.counts.approved + existing.counts.issued : 0;

  const submit = () => {
    const payload = {
      name: name.trim(),
      registrationStartAt: new Date(startAt).toISOString(),
      registrationEndAt: new Date(endAt).toISOString(),
      capacity: capacityValue,
      pickupInfo: pickupInfo.trim(),
      description: description.trim(),
    };
    if (existing) update.mutate({ id: existing.id, payload }, { onSuccess: onClose });
    else create.mutate(payload, { onSuccess: onClose });
  };

  return (
    <>
      <Modal
        open={draft !== null}
        onClose={onClose}
        title={existing ? 'Sửa đợt đăng ký' : 'Mở đợt đăng ký thẻ'}
        subtitle={
          existing
            ? `${taken} người đã đăng ký`
            : 'Sinh viên, giảng viên thấy đợt trên app và đăng ký trong khung thời gian này.'
        }
        footer={
          <>
            {existing && existing.status !== 'CLOSED' && (
              <Button variant="danger" className="mr-auto" onClick={() => setConfirm('close')}>
                Đóng đợt
              </Button>
            )}
            {existing && taken === 0 && existing.counts.rejected + existing.counts.cancelled === 0 && (
              <Button
                variant="ghost"
                className={existing.status === 'CLOSED' ? 'mr-auto' : undefined}
                onClick={() => setConfirm('delete')}
              >
                Xoá đợt
              </Button>
            )}
            <Button variant="neutral" onClick={onClose} disabled={mutation.isPending}>
              Huỷ
            </Button>
            <Button onClick={submit} isLoading={mutation.isPending} disabled={!valid}>
              {existing ? 'Lưu' : 'Mở đợt'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <ErrorBanner message={error ? resolveApiErrorMessage(error) : null} />
          <Field label="Tên đợt" required htmlFor="bt-name">
            <TextInput
              id="bt-name"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              placeholder="Đợt 1 - Học kỳ 1 2026-2027"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mở đăng ký" required htmlFor="bt-start">
              <TextInput id="bt-start" type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
            </Field>
            <Field
              label="Kết thúc"
              required
              htmlFor="bt-end"
              error={windowInvalid ? 'Phải sau thời điểm mở đăng ký' : null}
            >
              <TextInput
                id="bt-end"
                type="datetime-local"
                value={endAt}
                invalid={windowInvalid}
                onChange={(e) => setEndAt(e.target.value)}
              />
            </Field>
          </div>
          <Field
            label="Số suất"
            htmlFor="bt-capacity"
            hint={existing && taken > 0 ? `Không nhỏ hơn ${taken} (số đã đăng ký). Bỏ trống = không giới hạn.` : 'Bỏ trống = không giới hạn.'}
            error={capacityInvalid ? 'Số suất phải là số nguyên dương' : null}
          >
            <TextInput
              id="bt-capacity"
              inputMode="numeric"
              value={capacity}
              invalid={capacityInvalid}
              onChange={(e) => setCapacity(e.target.value.replace(/[^\d]/g, ''))}
              suffix="thẻ"
            />
          </Field>
          <Field label="Nơi nhận thẻ" htmlFor="bt-pickup" hint="Gửi kèm thông báo khi yêu cầu được duyệt.">
            <TextInput
              id="bt-pickup"
              value={pickupInfo}
              maxLength={500}
              onChange={(e) => setPickupInfo(e.target.value)}
              placeholder="Phòng quản lý bãi xe, 8h-16h các ngày trong tuần"
            />
          </Field>
          <Field label="Mô tả" htmlFor="bt-desc">
            <Textarea id="bt-desc" rows={2} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirm !== null && existing !== null}
        tone="danger"
        title={confirm === 'delete' ? 'Xoá đợt đăng ký?' : 'Đóng đợt đăng ký?'}
        message={
          confirm === 'delete'
            ? 'Đợt chưa có ai đăng ký nên sẽ bị xoá hẳn.'
            : 'Đợt ngừng nhận đăng ký ngay. Yêu cầu đã nhận vẫn được duyệt và cấp thẻ bình thường.'
        }
        confirmLabel={confirm === 'delete' ? 'Xoá' : 'Đóng đợt'}
        isConfirming={close.isPending || remove.isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (!existing) return;
          const done = { onSuccess: onClose, onSettled: () => setConfirm(null) };
          if (confirm === 'delete') {
            remove.mutate(existing.id, { ...done, onSuccess: () => (onDeleted?.(existing.id), onClose()) });
          } else {
            close.mutate(existing.id, done);
          }
        }}
      />
    </>
  );
}
