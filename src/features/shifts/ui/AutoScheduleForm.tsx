import { useState } from 'react';
import { Button } from '@shared/ui/Button';
import { Icon } from '@shared/ui/layout';
import { Switch } from '@shared/ui/Switch';
import { CONTROL, Field, Select, TextInput } from '@shared/ui/form/fields';
import { formatIsoDate, formatRange } from '@shared/utils/date-range.utils';
import { cn } from '@shared/utils/cn';
import type { AdminUserItem } from '@shared/models/admin.model';
import { MAX_TEMPLATES, PERIOD_PRESETS, type AutoScheduleConfig, type TemplateDraft } from '../libs/auto-schedule';
import { useApprovedLeaves } from '../libs/use-guard-leaves';
import { GuardPickerModal } from './GuardPickerModal';

const MAX_NAMES_SHOWN = 3;

interface AutoScheduleFormProps {
  config: AutoScheduleConfig;
  guards: AdminUserItem[];
  onChange: (patch: Partial<AutoScheduleConfig>) => void;
}

function SectionTitle({ children }: { children: string }) {
  return <h3 className="text-[15px] font-semibold tracking-[-.01em] text-main">{children}</h3>;
}

// ============================================================
// AutoScheduleForm - bước 1: kỳ xếp, mẫu ca, bảo vệ tham gia, ngày nghỉ và ràng buộc
// ============================================================
export function AutoScheduleForm({ config, guards, onChange }: AutoScheduleFormProps) {
  const [leaveGuard, setLeaveGuard] = useState(String(guards[0]?.id ?? ''));
  const [leaveDate, setLeaveDate] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  // Đơn đã duyệt được bộ xếp ca tự áp dụng, hiện ra để admin không nhập lại lần nữa
  const approved = useApprovedLeaves(config.from, config.to).data ?? [];

  const guardName = (id: number) => {
    const guard = guards.find((g) => g.id === id);
    return guard?.fullName ?? guard?.email ?? `#${id}`;
  };

  const updateTemplate = (key: number, patch: Partial<TemplateDraft>) =>
    onChange({ templates: config.templates.map((t) => (t.key === key ? { ...t, ...patch } : t)) });

  const addTemplate = () => {
    const key = Math.max(0, ...config.templates.map((t) => t.key)) + 1;
    onChange({
      templates: [...config.templates, { key, label: '', startTime: '08:00', endTime: '17:00', required: 1, location: '' }],
    });
  };

  const pickedSummary = () => {
    const count = config.guardIds.length;
    if (count === 0) return 'Chọn bảo vệ';
    if (count === guards.length) return `Tất cả ${count} bảo vệ`;
    const names = config.guardIds.slice(0, MAX_NAMES_SHOWN).map(guardName).join(', ');
    return count > MAX_NAMES_SHOWN ? `${names} và ${count - MAX_NAMES_SHOWN} người khác` : names;
  };

  const addLeave = () => {
    const guardId = Number(leaveGuard);
    if (!guardId || !leaveDate) return;
    if (!config.leaves.some((l) => l.guardId === guardId && l.date === leaveDate))
      onChange({ leaves: [...config.leaves, { guardId, date: leaveDate }] });
    setLeaveDate('');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <SectionTitle>Kỳ xếp lịch</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {PERIOD_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChange(preset.range())}
              className="rounded-full bg-accent px-3 py-1.5 text-[13px] font-semibold text-main transition-colors hover:bg-brand-soft hover:text-brand"
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Từ ngày" required htmlFor="auto-from">
            <TextInput id="auto-from" type="date" value={config.from} onChange={(e) => onChange({ from: e.target.value })} />
          </Field>
          <Field label="Đến ngày" required htmlFor="auto-to">
            <TextInput id="auto-to" type="date" value={config.to} onChange={(e) => onChange({ to: e.target.value })} />
          </Field>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Ca cần phủ mỗi ngày</SectionTitle>
        <div className="flex flex-col gap-2.5">
          {config.templates.map((template, index) => (
            <div
              key={template.key}
              className="grid items-end gap-2.5 sm:grid-cols-[minmax(0,1fr)_112px_112px_84px_minmax(0,1fr)_36px]"
            >
              <Field label={index === 0 ? 'Tên ca' : undefined}>
                <TextInput
                  aria-label="Tên ca"
                  value={template.label}
                  maxLength={30}
                  onChange={(e) => updateTemplate(template.key, { label: e.target.value })}
                />
              </Field>
              <Field label={index === 0 ? 'Bắt đầu' : undefined}>
                <TextInput
                  aria-label="Giờ bắt đầu"
                  type="time"
                  value={template.startTime}
                  onChange={(e) => updateTemplate(template.key, { startTime: e.target.value })}
                />
              </Field>
              <Field label={index === 0 ? 'Kết thúc' : undefined}>
                <TextInput
                  aria-label="Giờ kết thúc"
                  type="time"
                  value={template.endTime}
                  onChange={(e) => updateTemplate(template.key, { endTime: e.target.value })}
                />
              </Field>
              <Field label={index === 0 ? 'Số người' : undefined}>
                <TextInput
                  aria-label="Số người"
                  type="number"
                  min={1}
                  max={10}
                  value={template.required}
                  onChange={(e) => updateTemplate(template.key, { required: Number(e.target.value) })}
                />
              </Field>
              <Field label={index === 0 ? 'Vị trí' : undefined}>
                <TextInput
                  aria-label="Vị trí trực"
                  value={template.location}
                  maxLength={60}
                  placeholder="Cổng A"
                  onChange={(e) => updateTemplate(template.key, { location: e.target.value })}
                />
              </Field>
              <button
                type="button"
                aria-label={`Bỏ ca ${template.label}`}
                disabled={config.templates.length === 1}
                onClick={() => onChange({ templates: config.templates.filter((t) => t.key !== template.key) })}
                className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-40"
              >
                <Icon name="trash" size={16} />
              </button>
            </div>
          ))}
        </div>
        {config.templates.length < MAX_TEMPLATES && (
          <div>
            <Button variant="neutral" size="sm" leftIcon={<Icon name="plus" size={14} />} onClick={addTemplate}>
              Thêm ca
            </Button>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Bảo vệ tham gia</SectionTitle>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setPickerOpen(true)}
          className={cn(CONTROL, 'flex h-10 items-center justify-between gap-3 text-left')}
        >
          <span className={cn('truncate', config.guardIds.length === 0 && 'text-muted')}>{pickedSummary()}</span>
          <Icon name="chevronRight" size={16} strokeWidth={2.3} className="shrink-0 text-muted" />
        </button>
        {pickerOpen && (
          <GuardPickerModal
            guards={guards}
            selected={config.guardIds}
            leaves={approved}
            onClose={() => setPickerOpen(false)}
            onConfirm={(guardIds) => {
              onChange({ guardIds });
              setPickerOpen(false);
            }}
          />
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Ngày xin nghỉ</SectionTitle>
        <div className="grid items-end gap-2.5 sm:grid-cols-[minmax(0,1fr)_170px_auto]">
          <Select aria-label="Bảo vệ xin nghỉ" value={leaveGuard} onChange={(e) => setLeaveGuard(e.target.value)}>
            {guards.map((guard) => (
              <option key={guard.id} value={guard.id}>
                {guard.fullName ?? guard.email}
              </option>
            ))}
          </Select>
          <TextInput
            aria-label="Ngày nghỉ"
            type="date"
            min={config.from}
            max={config.to}
            value={leaveDate}
            onChange={(e) => setLeaveDate(e.target.value)}
          />
          <Button variant="neutral" onClick={addLeave} disabled={!leaveGuard || !leaveDate}>
            Thêm
          </Button>
        </div>
        {approved.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {approved.map((leave) => (
              <span key={leave.id} className="rounded-full bg-success/15 px-3 py-1 text-[13px] font-medium text-success">
                {leave.guard.fullName ?? leave.guard.email}, {formatRange({ from: leave.fromDate, to: leave.toDate })}
              </span>
            ))}
          </div>
        )}
        {config.leaves.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {config.leaves.map((leave) => (
              <span
                key={`${leave.guardId}-${leave.date}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent py-1 pr-1.5 pl-3 text-[13px] font-medium text-main"
              >
                {guardName(leave.guardId)}, {formatIsoDate(leave.date)}
                <button
                  type="button"
                  aria-label="Bỏ ngày nghỉ"
                  onClick={() => onChange({ leaves: config.leaves.filter((l) => l !== leave) })}
                  className="grid h-5 w-5 place-items-center rounded-full text-muted transition-colors hover:bg-main/10 hover:text-main"
                >
                  <Icon name="close" size={11} strokeWidth={2.6} />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Ràng buộc</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Nghỉ giữa hai ca (giờ)" htmlFor="auto-rest">
            <TextInput
              id="auto-rest"
              type="number"
              min={0}
              max={24}
              value={config.minRestHours}
              onChange={(e) => onChange({ minRestHours: Number(e.target.value) })}
            />
          </Field>
          <Field label="Tối đa giờ mỗi tuần" htmlFor="auto-week">
            <TextInput
              id="auto-week"
              type="number"
              min={8}
              max={84}
              value={config.maxHoursPerWeek}
              onChange={(e) => onChange({ maxHoursPerWeek: Number(e.target.value) })}
            />
          </Field>
          <Field label="Tối đa ngày liên tiếp" htmlFor="auto-streak">
            <TextInput
              id="auto-streak"
              type="number"
              min={1}
              max={14}
              value={config.maxConsecutiveDays}
              onChange={(e) => onChange({ maxConsecutiveDays: Number(e.target.value) })}
            />
          </Field>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-accent px-4 py-3">
          <span className="text-[15px] font-medium text-main">Xếp lại các ca thường chưa diễn ra trong kỳ</span>
          <Switch
            label="Xếp lại các ca thường chưa diễn ra trong kỳ"
            checked={config.replaceExisting}
            onChange={(replaceExisting) => onChange({ replaceExisting })}
          />
        </div>
      </section>
    </div>
  );
}
