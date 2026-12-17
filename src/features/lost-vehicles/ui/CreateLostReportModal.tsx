import { useState } from 'react';
import { Modal } from '@shared/ui/Overlay';
import { Button } from '@shared/ui/Button';
import { ErrorBanner } from '@shared/ui/Chip';
import { Field, Textarea, TextInput } from '@shared/ui/form/fields';
import { PlateInput } from '@features/gate-monitor/ui/PlateInput';
import { useCreateStaffLostReport } from '../libs/use-lost-vehicles';

const EMPTY = { plate: '', reporterName: '', reporterPhone: '', description: '' };
const PHONE = /^[0-9+ ]{9,15}$/;

/** Bảo vệ lập hộ ở chốt: khách vãng lai không có app, hoặc chủ xe tới báo trực tiếp. */
export function CreateLostReportModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const [form, setForm] = useState(EMPTY);
  const create = useCreateStaffLostReport();
  const set = (key: keyof typeof EMPTY) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  const valid =
    form.plate.trim().length > 0 &&
    form.reporterName.trim().length >= 2 &&
    PHONE.test(form.reporterPhone.trim()) &&
    form.description.trim().length >= 10;

  const close = () => {
    setForm(EMPTY);
    create.reset();
    onClose();
  };

  const submit = () =>
    create.mutate(
      {
        plate: form.plate.trim(),
        reporterName: form.reporterName.trim(),
        reporterPhone: form.reporterPhone.trim(),
        description: form.description.trim(),
      },
      {
        onSuccess: (detail) => {
          close();
          onCreated(detail.id);
        },
      }
    );

  return (
    <Modal
      open={open}
      onClose={close}
      title="Lập báo mất xe tại chốt"
      subtitle="Xe còn trong bãi sẽ bị giữ ở cổng ra ngay khi lập."
      footer={
        <>
          <Button type="button" variant="neutral" onClick={close}>
            Huỷ
          </Button>
          <Button type="button" id="lost-create-submit" disabled={!valid} isLoading={create.isPending} onClick={submit}>
            Lập báo mất
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <PlateInput id="lost-create-plate" value={form.plate} onChange={set('plate')} onSubmit={() => valid && submit()} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Người báo" required htmlFor="lost-create-name">
            <TextInput id="lost-create-name" value={form.reporterName} onChange={(e) => set('reporterName')(e.target.value)} />
          </Field>
          <Field label="Số điện thoại" required htmlFor="lost-create-phone">
            <TextInput
              id="lost-create-phone"
              inputMode="tel"
              value={form.reporterPhone}
              onChange={(e) => set('reporterPhone')(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Mô tả" required hint="Gửi lúc nào, để ở đâu, đã đối chiếu giấy tờ gì." htmlFor="lost-create-desc">
          <Textarea
            id="lost-create-desc"
            rows={3}
            maxLength={1000}
            value={form.description}
            onChange={(e) => set('description')(e.target.value)}
          />
        </Field>
        <ErrorBanner message={create.errorMessage} />
      </div>
    </Modal>
  );
}
