import { useState, type FormEvent } from 'react';
import type { PricingRule, PricingRuleStatus } from '@shared/models/pricing-rule.model';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner, type ChipTone } from '@shared/ui/Chip';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { Field, TextInput } from '@shared/ui/form/fields';
import { Icon } from '@shared/ui/layout';
import { Modal } from '@shared/ui/Overlay';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatNumber } from '@shared/utils/format.utils';
import { useCancelPricingRule, useCreatePricingRule, usePricingRules } from '../libs/use-pricing-rules';

const MAX_PRICE = 1_000_000;
// Báo trước ít hơn mức này thì nhắc admin, không chặn
const MIN_NOTICE_HOURS = 24;
const FORM_ID = 'create-pricing-rule';
const PRICING_DATE = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'medium',
});

const STATUSES: Record<PricingRuleStatus, { label: string; tone: ChipTone }> = {
  ACTIVE: { label: 'Đang áp dụng', tone: 'success' },
  SCHEDULED: { label: 'Sắp áp dụng', tone: 'info' },
  SUPERSEDED: { label: 'Đã thay thế', tone: 'neutral' },
};

const COLUMNS: Column<PricingRule>[] = [
  { key: 'name', header: 'Tên biểu giá', cell: (rule) => <span className="font-medium text-main">{rule.name}</span> },
  { key: 'basePrice', header: 'Giá mỗi lượt', align: 'right', cell: (rule) => `${formatNumber(rule.basePrice)} ₫` },
  { key: 'overnightPenalty', header: 'Phí phạt gửi qua đêm', align: 'right', cell: (rule) => `${formatNumber(rule.overnightPenalty)} ₫` },
  {
    key: 'effectiveFrom',
    header: 'Ngày/giờ áp dụng (UTC+7)',
    cell: (rule) => rule.effectiveFrom ? PRICING_DATE.format(new Date(rule.effectiveFrom)) : '—',
  },
  {
    key: 'status',
    header: 'Trạng thái',
    cell: (rule) => <Chip tone={STATUSES[rule.status].tone} dot>{STATUSES[rule.status].label}</Chip>,
  },
];

export function PricingRulesPage() {
  const { data, isLoading, isError, error } = usePricingRules();
  const [formOpen, setFormOpen] = useState(false);
  const [cancelling, setCancelling] = useState<PricingRule | null>(null);
  const cancel = useCancelPricingRule();

  const columns: Column<PricingRule>[] = [
    ...COLUMNS,
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (rule) => rule.status === 'SCHEDULED' && (
        <Button variant="danger" size="sm" onClick={() => setCancelling(rule)}>Hủy lịch</Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end">
        <Button leftIcon={<Icon name="plus" size={16} />} onClick={() => setFormOpen(true)}>
          Thêm biểu giá
        </Button>
      </div>
      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : null} />
      <DataTable
        columns={columns}
        rows={data ?? []}
        rowKey={(rule) => rule.id}
        isLoading={isLoading}
        emptyText={isError ? 'Chưa tải được biểu giá.' : 'Chưa có biểu giá.'}
      />
      {formOpen && <PricingRuleForm onClose={() => setFormOpen(false)} />}
      <ConfirmDialog
        open={cancelling !== null}
        title="Hủy lịch đổi giá"
        tone="danger"
        message={
          <>
            <p>Hủy biểu giá <strong>{cancelling?.name}</strong>? Sinh viên và giảng viên sẽ nhận thông báo hủy.</p>
            <ErrorBanner message={cancel.isError ? resolveApiErrorMessage(cancel.error) : null} />
          </>
        }
        cancelLabel="Đóng"
        confirmLabel="Hủy lịch"
        isConfirming={cancel.isPending}
        onConfirm={() => cancelling && cancel.mutate(cancelling.id, { onSuccess: () => setCancelling(null) })}
        onCancel={() => { setCancelling(null); cancel.reset(); }}
      />
    </div>
  );
}

function PricingRuleForm({ onClose }: { onClose: () => void }) {
  const create = useCreatePricingRule();
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isShortNotice, setIsShortNotice] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (create.isPending) return;

    const values = new FormData(event.currentTarget);
    const name = String(values.get('name') ?? '').trim();
    const effectiveFrom = `${values.get('effectiveFrom') ?? ''}+07:00`;
    const effectiveTime = Date.parse(effectiveFrom);

    if (name.length === 0) {
      setValidationError('Nhập tên biểu giá.');
      return;
    }
    if (!Number.isFinite(effectiveTime) || effectiveTime <= Date.now()) {
      setValidationError('Ngày/giờ áp dụng phải sau thời điểm hiện tại.');
      return;
    }

    setValidationError(null);
    create.mutate({
      name,
      basePrice: Number(values.get('basePrice')),
      overnightPenalty: Number(values.get('overnightPenalty')),
      effectiveFrom,
    }, { onSuccess: onClose });
  }

  return (
    <Modal
      open
      title="Thêm biểu giá"
      onClose={create.isPending ? () => {} : onClose}
      footer={(
        <>
          <Button variant="neutral" disabled={create.isPending} onClick={onClose}>Hủy</Button>
          <Button isLoading={create.isPending} type="submit" form={FORM_ID}>Lên lịch áp dụng</Button>
        </>
      )}
    >
      <form id={FORM_ID} onSubmit={submit} className="flex flex-col gap-4">
        <p className="text-[14px] text-muted">Sinh viên và giảng viên nhận thông báo ngay khi lên lịch.</p>
        <ErrorBanner message={validationError ?? (create.isError ? resolveApiErrorMessage(create.error) : null)} />
        <Field label="Tên biểu giá" htmlFor="pricing-rule-name">
          <TextInput id="pricing-rule-name" name="name" maxLength={100} required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Giá mỗi lượt" htmlFor="pricing-rule-base-price">
            <TextInput id="pricing-rule-base-price" name="basePrice" type="number" min={0} max={MAX_PRICE} step={1} suffix="₫" required />
          </Field>
          <Field label="Phí phạt gửi qua đêm" htmlFor="pricing-rule-overnight-penalty">
            <TextInput id="pricing-rule-overnight-penalty" name="overnightPenalty" type="number" min={0} max={MAX_PRICE} step={1} suffix="₫" required />
          </Field>
        </div>
        <Field label="Ngày/giờ áp dụng" htmlFor="pricing-rule-effective-from" hint="Giờ Việt Nam. Xe vào trước mốc này vẫn tính theo giá cũ">
          <TextInput
            id="pricing-rule-effective-from"
            name="effectiveFrom"
            type="datetime-local"
            required
            onChange={(event) => {
              const hoursLeft = (Date.parse(`${event.target.value}+07:00`) - Date.now()) / 3_600_000;
              setIsShortNotice(hoursLeft > 0 && hoursLeft < MIN_NOTICE_HOURS);
            }}
          />
        </Field>
        {isShortNotice && (
          <p role="status" className="px-1 text-[13.5px] font-medium text-warning">
            Còn chưa đầy {MIN_NOTICE_HOURS} giờ, người gửi xe có thể không kịp biết giá mới.
          </p>
        )}
      </form>
    </Modal>
  );
}
