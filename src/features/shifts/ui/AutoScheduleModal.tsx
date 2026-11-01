import { useState } from 'react';
import { Button } from '@shared/ui/Button';
import { ErrorBanner } from '@shared/ui/Chip';
import { Icon } from '@shared/ui/layout';
import { Modal } from '@shared/ui/Overlay';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatRange } from '@shared/utils/date-range.utils';
import type { AdminUserItem, AutoScheduleResult } from '@shared/models/admin.model';
import { defaultConfig, isConfigValid, toPayload, type AutoScheduleConfig } from '../libs/auto-schedule';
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
// AutoScheduleModal - cấu hình → chạy tối ưu → xem phương án → áp dụng. Chỉ bước cuối mới ghi lịch.
// Trang chỉ mount modal khi mở nên mỗi lần mở là một cấu hình mới.
// ============================================================
export function AutoScheduleModal({ guards, onClose, onApplied }: AutoScheduleModalProps) {
  const { preview, apply } = useAutoSchedule();
  const [config, setConfig] = useState<AutoScheduleConfig>(() => defaultConfig(guards.map((g) => g.id)));
  const [result, setResult] = useState<AutoScheduleResult | null>(null);

  const run = () => {
    apply.reset();
    preview.mutate(toPayload(config), { onSuccess: setResult });
  };

  const submit = () => {
    if (!result) return;
    apply.mutate(
      { from: result.from, to: result.to, shifts: result.proposals, replaceExisting: config.replaceExisting },
      { onSuccess: () => onApplied(result.from) },
    );
  };

  const busy = preview.isPending || apply.isPending;
  const error = preview.error ?? apply.error;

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
            <Button variant="neutral" className="mr-auto" onClick={() => setResult(null)} disabled={busy}>
              Chỉnh lại
            </Button>
            <Button variant="secondary" leftIcon={<Icon name="refresh" size={15} />} onClick={run} isLoading={preview.isPending} disabled={apply.isPending}>
              Chạy lại
            </Button>
            <Button onClick={submit} isLoading={apply.isPending} disabled={preview.isPending || result.proposals.length === 0}>
              Áp dụng {result.proposals.length} ca
            </Button>
          </>
        ) : (
          <>
            <Button variant="neutral" onClick={onClose} disabled={busy}>
              Hủy
            </Button>
            <Button leftIcon={<Icon name="play" size={15} />} onClick={run} isLoading={preview.isPending} disabled={!isConfigValid(config)}>
              Chạy tối ưu
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBanner message={error ? resolveApiErrorMessage(error) : null} />
        {result ? (
          <AutoSchedulePreview result={result} />
        ) : (
          <AutoScheduleForm config={config} guards={guards} onChange={(patch) => setConfig((c) => ({ ...c, ...patch }))} />
        )}
      </div>
    </Modal>
  );
}
