import { useEffect, useMemo, useState } from 'react';
import { Button } from '@shared/ui/Button';
import { ErrorBanner } from '@shared/ui/Chip';
import { Field, TextInput } from '@shared/ui/form/fields';
import { Icon, Panel } from '@shared/ui/layout';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime, formatNumber } from '@shared/utils/format.utils';
import type { SystemSettingItem } from '@shared/models/admin.model';
import { useSystemSettings, useUpdateSystemSettings } from '../libs/use-system-settings';

const GROUP_TITLES: Record<SystemSettingItem['group'], { title: string; icon: 'pin' | 'shield' }> = {
  parking: { title: 'Bãi xe & giá gửi', icon: 'pin' },
  reputation: { title: 'Điểm uy tín', icon: 'shield' },
};

// ============================================================
// SystemSettingsPanel - giá gửi xe theo giờ, phí vãng lai, sức chứa, điểm uy tín ban đầu, ngưỡng cảnh báo
// ============================================================
export function SystemSettingsPanel() {
  const { data: settings = [], isLoading, isError, error } = useSystemSettings(true);
  const save = useUpdateSystemSettings();
  const [draft, setDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    setDraft(Object.fromEntries(settings.map((s) => [s.key, String(s.value)])));
  }, [settings]);

  const changed = useMemo(
    () => settings.filter((s) => draft[s.key] !== undefined && Number(draft[s.key]) !== s.value),
    [settings, draft],
  );
  const invalid = settings.find((s) => {
    const v = Number(draft[s.key]);
    return draft[s.key] === '' || !Number.isFinite(v) || v < s.min || v > s.max;
  });
  const lastUpdated = settings.map((s) => s.updatedAt).filter(Boolean).sort().pop() ?? null;

  const submit = () => save.mutate(Object.fromEntries(changed.map((s) => [s.key, Number(draft[s.key])])));

  return (
    <Panel
      title="Cấu hình hệ thống"
      icon="gear"
      aside={lastUpdated && <span className="text-xs text-muted">Cập nhật lần cuối {formatDateTime(lastUpdated)}</span>}
    >
      {isLoading && <p className="text-sm text-muted">Đang tải cấu hình…</p>}
      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : save.isError ? resolveApiErrorMessage(save.error) : null} />

      <div className="flex flex-col gap-6">
        {(Object.keys(GROUP_TITLES) as SystemSettingItem['group'][]).map((group) => {
          const items = settings.filter((s) => s.group === group);
          if (items.length === 0) return null;
          return (
            <section key={group} className="flex flex-col gap-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-main">
                <Icon name={GROUP_TITLES[group].icon} size={15} className="text-brand" />
                {GROUP_TITLES[group].title}
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                {items.map((s) => {
                  const value = draft[s.key] ?? '';
                  const num = Number(value);
                  const outOfRange = value === '' || num < s.min || num > s.max;
                  return (
                    <Field
                      key={s.key}
                      label={s.label}
                      htmlFor={`st-${s.key}`}
                      error={outOfRange ? `Trong khoảng ${formatNumber(s.min)} - ${formatNumber(s.max)}` : null}
                      hint={`${s.description}. Mặc định ${formatNumber(s.defaultValue)} ${s.unit}.`}
                    >
                      <TextInput
                        id={`st-${s.key}`}
                        inputMode="numeric"
                        suffix={s.unit}
                        value={value}
                        invalid={outOfRange}
                        onChange={(e) => setDraft({ ...draft, [s.key]: e.target.value.replace(/\D/g, '') })}
                      />
                    </Field>
                  );
                })}
              </div>
            </section>
          );
        })}

        {settings.length > 0 && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-subtle pt-4">
            {save.isSuccess && changed.length === 0 && (
              <span className="mr-auto flex items-center gap-1.5 text-sm text-success">
                <Icon name="check" size={15} /> Đã lưu - áp dụng ngay cho dashboard và tài khoản đăng ký mới
              </span>
            )}
            <Button
              variant="secondary"
              disabled={changed.length === 0 || save.isPending}
              onClick={() => setDraft(Object.fromEntries(settings.map((s) => [s.key, String(s.value)])))}
            >
              Hoàn tác
            </Button>
            <Button onClick={submit} isLoading={save.isPending} disabled={changed.length === 0 || !!invalid}>
              Lưu {changed.length > 0 ? `${changed.length} thay đổi` : ''}
            </Button>
          </div>
        )}
      </div>
    </Panel>
  );
}
