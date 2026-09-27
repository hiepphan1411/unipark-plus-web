import { useEffect, useState } from 'react';
import { Modal } from '@shared/ui/Overlay';
import { Button } from '@shared/ui/Button';
import { ErrorBanner } from '@shared/ui/Chip';
import { Field, Select, TextInput } from '@shared/ui/form/fields';
import { ROLE_LABELS, type UserRole } from '@shared/models/user.model';
import type { AdminUserDetail } from '@shared/models/admin.model';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { useUserMutations } from '../libs/use-users';

interface UserFormModalProps {
  open: boolean;
  /** Có user = sửa, không có = thêm mới */
  user?: AdminUserDetail | null;
  onClose: () => void;
  onSaved?: (user: AdminUserDetail) => void;
}

const EMPTY = { email: '', fullName: '', password: '', role: 'student' as UserRole, phoneNumber: '', userIdNumber: '' };
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// ============================================================
// UserFormModal - thêm tài khoản thủ công / sửa thông tin tài khoản
// ============================================================
export function UserFormModal({ open, user, onClose, onSaved }: UserFormModalProps) {
  const isEdit = !!user;
  const { create, update } = useUserMutations();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      user
        ? {
            email: user.email,
            fullName: user.fullName ?? '',
            password: '',
            role: user.role,
            phoneNumber: user.phoneNumber ?? '',
            userIdNumber: user.userIdNumber ?? '',
          }
        : EMPTY,
    );
    create.reset();
    update.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user]);

  const set = (key: keyof typeof EMPTY) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!isEdit && !form.email.trim()) next.email = 'Nhập email hoặc tên đăng nhập';
    if (!form.fullName.trim()) next.fullName = 'Nhập họ tên';
    if (!isEdit && !PASSWORD_RULE.test(form.password)) next.password = 'Tối thiểu 8 ký tự, có cả chữ và số';
    if (form.phoneNumber && !/^[0-9+\s]{8,15}$/.test(form.phoneNumber)) next.phoneNumber = 'Số điện thoại không hợp lệ';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    const common = {
      fullName: form.fullName.trim(),
      role: form.role,
      phoneNumber: form.phoneNumber.trim(),
      userIdNumber: form.userIdNumber.trim(),
    };
    if (isEdit) {
      update.mutate({ id: user.id, payload: common }, { onSuccess: (saved) => (onSaved?.(saved), onClose()) });
    } else {
      create.mutate(
        { ...common, email: form.email.trim(), password: form.password },
        { onSuccess: (saved) => (onSaved?.(saved), onClose()) },
      );
    }
  };

  const mutation = isEdit ? update : create;
  const roleChanged = isEdit && form.role !== user.role;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Sửa tài khoản' : 'Thêm tài khoản'}
      subtitle={isEdit ? user.email : 'Tài khoản do Admin tạo được coi là đã xác thực email, đăng nhập được ngay.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button onClick={submit} isLoading={mutation.isPending}>
            {isEdit ? 'Lưu thay đổi' : 'Tạo tài khoản'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBanner message={mutation.isError ? resolveApiErrorMessage(mutation.error) : null} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Email / tên đăng nhập" required={!isEdit} error={errors.email} htmlFor="uf-email" className="md:col-span-2">
            <TextInput
              id="uf-email"
              value={form.email}
              disabled={isEdit}
              onChange={(e) => set('email')(e.target.value)}
              placeholder="nguyenvana@student.iuh.edu.vn"
              invalid={!!errors.email}
            />
          </Field>
          <Field label="Họ tên" required error={errors.fullName} htmlFor="uf-name">
            <TextInput id="uf-name" value={form.fullName} onChange={(e) => set('fullName')(e.target.value)} invalid={!!errors.fullName} />
          </Field>
          <Field label="Vai trò" required htmlFor="uf-role" hint={roleChanged ? 'Đổi vai trò sẽ đăng xuất người này khỏi mọi thiết bị' : undefined}>
            <Select id="uf-role" value={form.role} onChange={(e) => set('role')(e.target.value)}>
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="MSSV / mã cán bộ" htmlFor="uf-code">
            <TextInput id="uf-code" value={form.userIdNumber} onChange={(e) => set('userIdNumber')(e.target.value)} />
          </Field>
          <Field label="Số điện thoại" error={errors.phoneNumber} htmlFor="uf-phone">
            <TextInput
              id="uf-phone"
              inputMode="tel"
              value={form.phoneNumber}
              onChange={(e) => set('phoneNumber')(e.target.value)}
              invalid={!!errors.phoneNumber}
            />
          </Field>
          {!isEdit && (
            <Field label="Mật khẩu ban đầu" required error={errors.password} hint="Người dùng nên đổi sau lần đăng nhập đầu" htmlFor="uf-pass" className="md:col-span-2">
              <TextInput
                id="uf-pass"
                type="text"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => set('password')(e.target.value)}
                invalid={!!errors.password}
              />
            </Field>
          )}
        </div>
      </div>
    </Modal>
  );
}
