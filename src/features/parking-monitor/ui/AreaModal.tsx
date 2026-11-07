import { useEffect, useState } from 'react';
import { Button } from '@shared/ui/Button';
import { ErrorBanner } from '@shared/ui/Chip';
import { Field, Textarea, TextInput } from '@shared/ui/form/fields';
import { Modal } from '@shared/ui/Overlay';
import { Switch } from '@shared/ui/Switch';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { ParkingArea } from '@shared/models/parking-monitor.model';
import { useParkingConfigMutations } from '../libs/use-parking-monitor';
import { draftToRules, rulesToDraft, type RulesDraft } from '../libs/rules-draft';
import { RulesEditor } from './RulesEditor';

// ============================================================
// AreaModal - thêm/sửa nhà xe + ngưỡng mặc định áp cho mọi vùng của nhà xe
// ============================================================
export function AreaModal({ open, area, onClose }: { open: boolean; area: ParkingArea | null; onClose: () => void }) {
  const { createArea, updateArea } = useParkingConfigMutations();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [rules, setRules] = useState<RulesDraft>({});
  const mutation = area ? updateArea : createArea;

  useEffect(() => {
    if (!open) return;
    setCode(area?.code ?? '');
    setName(area?.name ?? '');
    setDescription(area?.description ?? '');
    setIsActive(area?.isActive ?? true);
    setRules(rulesToDraft(area?.defaultRules));
    createArea.reset();
    updateArea.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, area]);

  const save = () => {
    const payload = { code: code.trim(), name: name.trim(), description: description.trim(), isActive, defaultRules: draftToRules(rules) };
    if (area) updateArea.mutate({ id: area.id, payload }, { onSuccess: onClose });
    else createArea.mutate(payload, { onSuccess: onClose });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      width="lg"
      title={area ? `Sửa ${area.name}` : 'Thêm nhà xe'}
      footer={
        <>
          <Button variant="neutral" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={save} disabled={!code.trim() || !name.trim()} isLoading={mutation.isPending}>
            {area ? 'Lưu' : 'Thêm nhà xe'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBanner message={mutation.isError ? resolveApiErrorMessage(mutation.error) : null} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Mã nhà xe" required htmlFor="area-code">
            <TextInput id="area-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="NX-A" />
          </Field>
          <Field label="Tên" required htmlFor="area-name">
            <TextInput id="area-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nhà xe khu A" />
          </Field>
          <Field label="Mô tả" htmlFor="area-desc" className="md:col-span-2">
            <Textarea id="area-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
        </div>
        <label className="flex items-center justify-between gap-3 rounded-[16px] bg-accent px-4 py-3 text-[15px] text-main">
          Đang giám sát
          <Switch checked={isActive} onChange={setIsActive} label="Đang giám sát" />
        </label>
        <h3 className="px-1 text-[13px] font-medium text-muted">Ngưỡng mặc định cho các vùng (để trống = mặc định hệ thống)</h3>
        <RulesEditor draft={rules} onChange={setRules} />
      </div>
    </Modal>
  );
}
