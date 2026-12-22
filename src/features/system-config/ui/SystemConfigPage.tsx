import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@shared/constants/api.constants';
import { Button } from '@shared/ui/Button';
import { ErrorBanner } from '@shared/ui/Chip';
import { Field, TextInput } from '@shared/ui/form/fields';
import { Icon, Panel } from '@shared/ui/layout';
import { Switch } from '@shared/ui/Switch';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatNumber } from '@shared/utils/format.utils';
import type { BusinessConfigItem, BusinessConfigSection } from '@shared/models/admin.model';
import { useBusinessConfig, useUpdateBusinessConfig } from '../libs/use-business-config';

type Draft = Record<string, string>;

const EMPTY_ITEMS: BusinessConfigItem[] = [];
const isPricingItem = (item: BusinessConfigItem) => item.key.startsWith('pricing.');

const POINT_GROUPS: { title: string; keys: string[] }[] = [
  {
    title: 'Cộng điểm',
    keys: [
      'reputation.initialPoints',
      'REPUTATION_MAX_POINTS',
      'REPUTATION_CLEAN_CHECKIN_POINTS',
      'REPUTATION_CLEAN_DAILY_CAP',
    ],
  },
  {
    title: 'Trừ điểm',
    keys: [
      'REPUTATION_OVERNIGHT_POINTS',
      'REPUTATION_PENALTY_MINOR',
      'REPUTATION_PENALTY_MODERATE',
      'REPUTATION_PENALTY_SEVERE',
      'REPUTATION_PENALTY_FRAUD',
    ],
  },
  { title: 'Giám sát đậu xe', keys: ['PARKING_AUTO_PENALTY'] },
  { title: 'Hiển thị', keys: ['REPUTATION_SUMMARY_WINDOW_DAYS'] },
];

const TIERS = [
  { name: 'EXCELLENT', label: 'Xuất sắc', threshold: 'REPUTATION_EXCELLENT_THRESHOLD' },
  { name: 'GOOD', label: 'Tốt', threshold: 'REPUTATION_GOOD_THRESHOLD' },
  { name: 'IMPROVEMENT', label: 'Cần cải thiện', threshold: 'REPUTATION_IMPROVEMENT_THRESHOLD' },
  { name: 'WARNING', label: 'Cảnh báo', threshold: 'REPUTATION_RESTRICTED_THRESHOLD' },
] as const;

const TIER_COLUMNS = [
  { prefix: 'REPUTATION_FEE_DISCOUNT', label: 'Giảm phí lượt' },
  { prefix: 'REPUTATION_PACKAGE_DISCOUNT', label: 'Giảm giá gói' },
  { prefix: 'REPUTATION_DEBT_LIMIT', label: 'Hạn mức ghi nợ' },
] as const;

const toDraft = (items: BusinessConfigItem[]): Draft =>
  Object.fromEntries(items.filter((item) => !isPricingItem(item)).map((item) => [item.key, String(item.value)]));

function invalidReason(item: BusinessConfigItem, raw: string | undefined): string | null {
  const value = Number(raw);
  if (raw === undefined || raw.trim() === '' || raw === '-' || !Number.isInteger(value)) return 'Nhập số nguyên';
  if (value < item.min || value > item.max) {
    return `Từ ${formatNumber(item.min)} đến ${formatNumber(item.max)}`;
  }
  return null;
}

export function SystemConfigPage() {
  const { data: items = EMPTY_ITEMS, isLoading, isError, error } = useBusinessConfig();
  const save = useUpdateBusinessConfig();
  const [draft, setDraft] = useState<Draft>({});

  useEffect(() => setDraft(toDraft(items)), [items]);

  const byKey = useMemo(() => new Map(items.map((item) => [item.key, item])), [items]);
  const changed = items.filter((item) => draft[item.key] !== undefined && Number(draft[item.key]) !== item.value);
  const hasInvalid = items.some((item) => !isPricingItem(item) && invalidReason(item, draft[item.key]) !== null);
  const section = (name: BusinessConfigSection) => items.filter((item) => item.section === name);

  const setValue = (key: string, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  const submit = () => save.mutate(Object.fromEntries(changed.map((item) => [item.key, Number(draft[item.key])])));

  const field = (key: string) => {
    const item = byKey.get(key);
    return item ? <ConfigField key={key} item={item} raw={draft[key]} onChange={setValue} /> : null;
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="mr-auto text-[14px] text-muted">
          {changed.length > 0
            ? `${changed.length} thay đổi chưa lưu`
            : save.isSuccess
              ? 'Đã lưu, áp dụng cho lượt gửi xe và giao dịch mới'
              : 'Áp dụng ngay cho lượt gửi xe và giao dịch mới'}
        </span>
        <Button
          variant="neutral"
          disabled={changed.length === 0 || save.isPending}
          onClick={() => setDraft(toDraft(items))}
        >
          Hoàn tác
        </Button>
        <Button
          isLoading={save.isPending}
          disabled={changed.length === 0 || hasInvalid}
          leftIcon={<Icon name="check" size={16} strokeWidth={2.4} />}
          onClick={submit}
        >
          Lưu cấu hình
        </Button>
      </div>

      <ErrorBanner
        message={isError ? resolveApiErrorMessage(error) : save.isError ? resolveApiErrorMessage(save.error) : null}
      />
      {isLoading && <p className="px-1 text-[14px] text-muted">Đang tải cấu hình…</p>}

      {items.length > 0 && (
        <>
          <Panel title="Bãi xe và giá gửi">
            <div className="flex flex-col items-start gap-4">
              <div className="grid w-full gap-4 md:grid-cols-3">
                {section('parking').map((item) => isPricingItem(item) ? (
                  <div key={item.key} className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-main">{item.label}</span>
                    <div className="rounded-xl bg-accent px-3.5 py-2.5 text-sm text-body">
                      {formatNumber(item.value)} {item.unit}
                    </div>
                  </div>
                ) : field(item.key))}
              </div>
              <Link className="text-sm font-medium text-brand hover:underline" to={ROUTES.PRICING_RULES}>
                Quản lý biểu giá gửi xe
              </Link>
            </div>
          </Panel>

          <Panel title="Điểm uy tín">
            <div className="flex flex-col gap-6">
              {POINT_GROUPS.map((group) => (
                <section key={group.title} className="flex flex-col gap-3">
                  <h3 className="px-1 text-[13px] font-semibold text-main">{group.title}</h3>
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{group.keys.map(field)}</div>
                </section>
              ))}
            </div>
          </Panel>

          <Panel title="Hạng uy tín và quyền lợi">
            <TierTable byKey={byKey} draft={draft} onChange={setValue} />
          </Panel>

          <Panel title="Ví và gói tháng">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {section('wallet').map((item) => field(item.key))}
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

function ConfigField({
  item,
  raw,
  onChange,
}: {
  item: BusinessConfigItem;
  raw: string | undefined;
  onChange: (key: string, value: string) => void;
}) {
  if (item.kind === 'boolean') {
    return (
      <div className="flex min-h-10 items-center justify-between gap-3 self-end rounded-xl bg-accent px-3.5 py-2.5">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[14px] text-body">{item.label}</span>
          {item.hint && <span className="text-[12.5px] text-muted">{item.hint}</span>}
        </span>
        <Switch label={item.label} checked={raw === '1'} onChange={(on) => onChange(item.key, on ? '1' : '0')} />
      </div>
    );
  }
  const error = invalidReason(item, raw);
  return (
    <Field
      label={item.label}
      htmlFor={`cfg-${item.key}`}
      error={error}
      hint={item.hint ?? `Mặc định ${formatNumber(item.defaultValue)} ${item.unit}`}
    >
      <TextInput
        id={`cfg-${item.key}`}
        inputMode="numeric"
        suffix={item.unit}
        value={raw ?? ''}
        invalid={!!error}
        onChange={(e) => onChange(item.key, e.target.value.replace(item.min < 0 ? /[^\d-]/g : /\D/g, ''))}
      />
    </Field>
  );
}

function TierTable({
  byKey,
  draft,
  onChange,
}: {
  byKey: Map<string, BusinessConfigItem>;
  draft: Draft;
  onChange: (key: string, value: string) => void;
}) {
  const cell = (key: string) => {
    const item = byKey.get(key);
    if (!item) return <td key={key} className="px-2 py-2" />;
    const error = invalidReason(item, draft[key]);
    return (
      <td key={key} className="px-2 py-2">
        <TextInput
          aria-label={`${item.label} ${key}`}
          title={error ?? undefined}
          inputMode="numeric"
          suffix={item.unit}
          value={draft[key] ?? ''}
          invalid={!!error}
          className="min-w-[110px]"
          onChange={(e) => onChange(key, e.target.value.replace(/\D/g, ''))}
        />
      </td>
    );
  };
  const restrictedBelow = draft.REPUTATION_RESTRICTED_THRESHOLD ?? '';

  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="text-[13px] text-muted">
              <th className="px-2 pb-1 font-medium">Hạng</th>
              <th className="px-2 pb-1 font-medium">Điểm tối thiểu</th>
              {TIER_COLUMNS.map((column) => (
                <th key={column.prefix} className="px-2 pb-1 font-medium">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {TIERS.map((tier) => (
              <tr key={tier.name}>
                <td className="px-2 py-2 text-[14px] font-medium whitespace-nowrap text-main">{tier.label}</td>
                {cell(tier.threshold)}
                {TIER_COLUMNS.map((column) => cell(`${column.prefix}_${tier.name}`))}
              </tr>
            ))}
            <tr>
              <td className="px-2 py-3 text-[14px] font-medium whitespace-nowrap text-danger">Hạn chế</td>
              <td className="px-2 py-3 text-[14px] text-muted">Dưới {restrictedBelow} điểm</td>
              <td colSpan={TIER_COLUMNS.length} className="px-2 py-3 text-[14px] text-body">
                Không giảm giá, không ghi nợ. Thẻ và điện thoại không tự mở cổng, bảo vệ xác nhận tay.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="px-1 text-[13px] text-muted">
        Ngưỡng phải giảm dần từ Xuất sắc xuống Cảnh báo. Giảm phí lượt không áp vào phí phạt qua đêm.
      </p>
    </div>
  );
}
