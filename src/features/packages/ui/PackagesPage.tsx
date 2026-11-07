import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { Modal } from '@shared/ui/Overlay';
import { Field, Select, TextInput, Textarea } from '@shared/ui/form/fields';
import { Icon } from '@shared/ui/layout';
import { EmptyState } from '@shared/ui/List';
import { Spinner } from '@shared/ui/LoadingSpinner';
import { Switch } from '@shared/ui/Switch';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatMoney, formatNumber } from '@shared/utils/format.utils';
import { PACKAGE_TARGET_LABELS } from '@shared/constants/labels.constants';
import type { AdminPackage, PackageTargetRole } from '@shared/models/admin.model';
import { usePackageList, usePackageMutations } from '../libs/use-packages';

type Filter = 'all' | 'active' | 'hidden';

// ============================================================
// PackagesPage - "Quản lý gói dịch vụ" (Admin). App SV/GV đọc lại danh sách mỗi lần mở màn Ví
// nên đổi giá/ẩn gói có hiệu lực ngay lần mở kế tiếp
// ============================================================
export function PackagesPage() {
  const { data: packages = [], isLoading, isError, error } = usePackageList();
  const { setVisibility, remove } = usePackageMutations();
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<AdminPackage | 'new' | null>(null);
  const [deleting, setDeleting] = useState<AdminPackage | null>(null);
  const deletingPackage = packages.find((p) => p.id === deleting?.id);
  const deletionConflict = remove.isError && (remove.error as { response?: { status?: number } }).response?.status === 409;
  const deletionBlocked = deletingPackage?.canDelete === false || deletionConflict;

  const shown = packages.filter((p) => (filter === 'all' ? true : filter === 'active' ? p.isActive : !p.isActive));
  const mutationError = setVisibility.isError
    ? resolveApiErrorMessage(setVisibility.error)
    : remove.isError && !deleting
      ? resolveApiErrorMessage(remove.error)
      : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <SegmentedControl
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: `Tất cả (${packages.length})` },
            { value: 'active', label: 'Đang bán' },
            { value: 'hidden', label: 'Đang ẩn' },
          ]}
        />
        <Button className="ml-auto" leftIcon={<Icon name="plus" size={16} />} onClick={() => setEditing('new')}>
          Thêm gói
        </Button>
      </div>

      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : mutationError} />
      <p className="text-[13px] leading-relaxed text-muted">
        Ẩn gói để ngừng bán và ngừng tự gia hạn. Người đã mua vẫn dùng hết thời hạn; thao tác này không hủy gói hoặc hoàn tiền.
      </p>

      {isLoading ? (
        <div className="flex justify-center py-16 text-muted">
          <Spinner size={22} />
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-card bg-surface shadow-card">
          <EmptyState title="Chưa có gói nào trong mục này" description="Bấm Thêm gói để tạo gói tháng cho sinh viên, giảng viên." />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <article
              key={p.id}
              className={clsx(
                'flex flex-col gap-4 rounded-card bg-surface p-5 shadow-card transition-opacity duration-300',
                !p.isActive && 'opacity-70',
              )}
            >
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[17px] font-semibold tracking-[-.02em] text-main">{p.name}</h3>
                  <p className="mt-0.5 text-[13px] text-muted">{PACKAGE_TARGET_LABELS[p.targetRole]}</p>
                </div>
                <Chip tone={p.isActive ? 'success' : 'neutral'} dot>
                  {p.isActive ? 'Đang bán' : 'Đang ẩn'}
                </Chip>
              </div>

              <div className="flex items-baseline gap-1.5">
                <span className="text-[28px] leading-none font-bold tracking-[-.03em] text-brand tabular-nums">{formatMoney(p.price)}</span>
                <span className="text-[14px] text-muted">/ {p.durationDays} ngày</span>
              </div>

              <p className="min-h-[40px] text-[14px] leading-relaxed text-body">
                {p.description ?? <span className="text-muted">Chưa có mô tả.</span>}
              </p>

              <div className="mt-auto flex flex-wrap items-center gap-1 border-t border-subtle pt-3 text-[13px] text-muted">
                <span className="mr-auto flex flex-col tabular-nums">
                  <span>{formatNumber(p.purchaseCount)} lượt mua</span>
                  <span>{formatNumber(p.usageCount)} lượt gửi xe</span>
                </span>
                <button
                  type="button"
                  onClick={() => setVisibility.mutate({ id: p.id, isActive: !p.isActive })}
                  disabled={setVisibility.isPending}
                  title={p.isActive ? 'Ngừng bán và ngừng tự gia hạn; giữ nguyên thời hạn đã mua' : undefined}
                  className="rounded-full px-3 py-1.5 font-semibold text-main transition-colors hover:bg-accent"
                >
                  {p.isActive ? 'Ẩn' : 'Mở bán'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(p)}
                  className="rounded-full px-3 py-1.5 font-semibold text-brand transition-colors hover:bg-brand-soft"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => { remove.reset(); setDeleting(p); }}
                  disabled={!p.canDelete}
                  title={!p.canDelete ? 'Gói đã có lịch sử mua hoặc lượt gửi xe - chỉ có thể ẩn để ngừng bán' : undefined}
                  className="rounded-full px-3 py-1.5 font-semibold text-danger transition-colors hover:bg-danger/10 disabled:text-faint disabled:hover:bg-transparent"
                >
                  Xóa
                </button>
              </div>
              {!p.canDelete && (
                <p className="text-[12px] leading-relaxed text-muted">
                  Đã có lịch sử mua hoặc lượt gửi xe; dùng Ẩn để ngừng bán.
                </p>
              )}
            </article>
          ))}
        </div>
      )}

      <PackageFormModal value={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        title="Xóa gói dịch vụ"
        tone="danger"
        message={
          <>
            <p>Xóa vĩnh viễn gói <strong>{deleting?.name}</strong>? Nếu chỉ muốn ngừng bán, hãy dùng nút Ẩn.</p>
            <ErrorBanner message={remove.isError ? resolveApiErrorMessage(remove.error) : null} />
            {deletionBlocked && !remove.isError && <p>Gói đã có lịch sử mua hoặc lượt gửi xe, hãy đóng hộp thoại và dùng nút Ẩn.</p>}
          </>
        }
        confirmLabel="Xóa gói"
        isConfirming={remove.isPending}
        confirmDisabled={deletionBlocked}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        onCancel={() => { setDeleting(null); remove.reset(); }}
      />
    </div>
  );
}

const EMPTY = { name: '', price: '', durationDays: '30', targetRole: 'all' as PackageTargetRole, description: '', isActive: true };

function PackageFormModal({ value, onClose }: { value: AdminPackage | 'new' | null; onClose: () => void }) {
  const { create, update } = usePackageMutations();
  const [form, setForm] = useState(EMPTY);
  const editing = value && value !== 'new' ? value : null;
  const mutation = editing ? update : create;

  useEffect(() => {
    if (!value) return;
    setForm(
      editing
        ? {
            name: editing.name,
            price: String(Math.round(Number(editing.price))),
            durationDays: String(editing.durationDays),
            targetRole: editing.targetRole,
            description: editing.description ?? '',
            isActive: editing.isActive,
          }
        : EMPTY,
    );
    create.reset();
    update.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const price = Number(form.price);
  const days = Number(form.durationDays);
  const valid = form.name.trim() && Number.isInteger(price) && price >= 0 && Number.isInteger(days) && days >= 1 && days <= 366;

  const submit = () => {
    const payload = {
      name: form.name.trim(),
      price,
      durationDays: days,
      targetRole: form.targetRole,
      description: form.description.trim(),
      isActive: form.isActive,
    };
    if (editing) update.mutate({ id: editing.id, payload }, { onSuccess: onClose });
    else create.mutate(payload, { onSuccess: onClose });
  };

  return (
    <Modal
      open={value !== null}
      onClose={onClose}
      title={editing ? 'Sửa gói dịch vụ' : 'Thêm gói dịch vụ'}
      subtitle={editing && editing.purchaseCount > 0 ? 'Giá mới chỉ áp dụng cho lượt mua sau, không ảnh hưởng gói đã bán.' : undefined}
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button onClick={submit} isLoading={mutation.isPending} disabled={!valid}>
            {editing ? 'Lưu thay đổi' : 'Tạo gói'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBanner message={mutation.isError ? resolveApiErrorMessage(mutation.error) : null} />
        <Field label="Tên gói" required htmlFor="pk-name">
          <TextInput id="pk-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Gói tháng Sinh viên" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Giá" required htmlFor="pk-price" hint={form.price ? formatMoney(price) : undefined}>
            <TextInput
              id="pk-price"
              inputMode="numeric"
              suffix="VND"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, '') })}
            />
          </Field>
          <Field label="Số ngày hiệu lực" required htmlFor="pk-days">
            <TextInput
              id="pk-days"
              inputMode="numeric"
              suffix="ngày"
              value={form.durationDays}
              onChange={(e) => setForm({ ...form, durationDays: e.target.value.replace(/\D/g, '') })}
            />
          </Field>
        </div>
        <Field label="Đối tượng được mua" htmlFor="pk-target">
          <Select id="pk-target" value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value as PackageTargetRole })}>
            {(Object.keys(PACKAGE_TARGET_LABELS) as PackageTargetRole[]).map((role) => (
              <option key={role} value={role}>
                {PACKAGE_TARGET_LABELS[role]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Mô tả" htmlFor="pk-desc">
          <Textarea
            id="pk-desc"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Gửi không giới hạn lượt trong thời hạn gói"
          />
        </Field>
        <div className="flex items-center gap-4 rounded-field bg-accent px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] text-main">Mở bán ngay</span>
            <span className="mt-0.5 block text-[13px] text-muted">Tắt để ngừng bán và tự gia hạn; giữ nguyên thời hạn đã mua.</span>
          </span>
          <Switch
            checked={form.isActive}
            onChange={(isActive) => setForm({ ...form, isActive })}
            label="Mở bán ngay"
          />
        </div>
      </div>
    </Modal>
  );
}
