import { useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { Pager } from '@shared/ui/Pager';
import { SearchInput, Select } from '@shared/ui/form/fields';
import { Icon } from '@shared/ui/layout';
import { useDebouncedValue } from '@shared/hooks/use-debounced-value';
import { ROLE_LABELS, type UserRole } from '@shared/models/user.model';
import type { AdminUserItem, UserSort, UserStatus } from '@shared/models/admin.model';
import { USER_STATUS } from '@shared/constants/labels.constants';
import { Avatar } from '@shared/ui/Avatar';
import { formatDate } from '@shared/utils/format.utils';
import { useUserList } from '../libs/use-users';
import { UserDetailDrawer } from './UserDetailDrawer';
import { UserFormModal } from './UserFormModal';

const PAGE_SIZE = 20;

const SORTS: { value: UserSort; label: string }[] = [
  { value: 'newest', label: 'Mới tạo trước' },
  { value: 'oldest', label: 'Cũ nhất trước' },
  { value: 'name', label: 'Tên A → Z' },
  { value: 'reputation_asc', label: 'Uy tín thấp trước' },
  { value: 'reputation_desc', label: 'Uy tín cao trước' },
];

const COLUMNS: Column<AdminUserItem>[] = [
  {
    key: 'user',
    header: 'Người dùng',
    cell: (u) => (
      <span className="flex min-w-0 items-center gap-3">
        <Avatar name={u.fullName ?? u.email} size={38} />
        <span className="min-w-0">
          <span className="block truncate font-medium tracking-[-.01em] text-main">{u.fullName ?? '(chưa đặt tên)'}</span>
          <span className="block truncate text-[13px] text-muted">{u.email}</span>
        </span>
      </span>
    ),
  },
  { key: 'code', header: 'Mã SV/GV', cell: (u) => <span className="tabular-nums">{u.userIdNumber ?? '–'}</span> },
  { key: 'role', header: 'Vai trò', cell: (u) => <Chip tone="brand">{ROLE_LABELS[u.role]}</Chip> },
  {
    key: 'status',
    header: 'Trạng thái',
    cell: (u) => (
      <Chip tone={USER_STATUS[u.status].tone} dot>
        {USER_STATUS[u.status].label}
      </Chip>
    ),
  },
  {
    key: 'rep',
    header: 'Uy tín',
    align: 'right',
    cell: (u) => (
      <span
        className={clsx(
          'inline-flex items-center gap-1 font-semibold tabular-nums',
          u.belowWarning ? 'text-danger' : 'text-main',
        )}
      >
        {u.belowWarning && <Icon name="trendDown" size={14} strokeWidth={2.2} />}
        {u.reputationPoint}
      </span>
    ),
  },
  { key: 'created', header: 'Ngày tạo', align: 'right', cell: (u) => <span className="text-muted tabular-nums">{formatDate(u.createdAt)}</span> },
];

// ============================================================
// UsersPage - "Quản lý tài khoản" (Admin)
// ============================================================
export function UsersPage() {
  const [keyword, setKeyword] = useState('');
  const [role, setRole] = useState<UserRole | ''>('');
  const [status, setStatus] = useState<UserStatus | ''>('');
  const [sort, setSort] = useState<UserSort>('newest');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const q = useDebouncedValue(keyword);

  const { users, total, isLoading, isFetching, errorMessage } = useUserList({
    q,
    role: role || undefined,
    status: status || undefined,
    sort,
    page,
    limit: PAGE_SIZE,
  });

  const withReset = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput
          value={keyword}
          onChange={withReset(setKeyword)}
          placeholder="Tìm theo tên, email, SĐT, MSSV…"
          className="w-full sm:w-[300px]"
        />
        <Select value={role} onChange={(e) => withReset(setRole)(e.target.value as UserRole | '')} className="w-auto" aria-label="Lọc vai trò">
          <option value="">Mọi vai trò</option>
          {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => withReset(setStatus)(e.target.value as UserStatus | '')} className="w-auto" aria-label="Lọc trạng thái">
          <option value="">Mọi trạng thái</option>
          <option value="active">Hoạt động</option>
          <option value="locked">Đã khóa</option>
        </Select>
        <Select value={sort} onChange={(e) => withReset(setSort)(e.target.value as UserSort)} className="w-auto" aria-label="Sắp xếp">
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
        <Button className="ml-auto" leftIcon={<Icon name="plus" size={16} />} onClick={() => setCreating(true)}>
          Thêm tài khoản
        </Button>
      </div>

      <ErrorBanner message={errorMessage} />
      <DataTable
        columns={COLUMNS}
        rows={users}
        rowKey={(u) => u.id}
        onRowClick={(u) => setSelectedId(u.id)}
        isLoading={isLoading}
        isFetching={isFetching}
        emptyText="Không tìm thấy tài khoản nào."
      />
      <Pager page={page} limit={PAGE_SIZE} total={total} onChange={setPage} />

      <UserDetailDrawer userId={selectedId} onClose={() => setSelectedId(null)} />
      <UserFormModal open={creating} onClose={() => setCreating(false)} onSaved={(u) => setSelectedId(u.id)} />
    </div>
  );
}
