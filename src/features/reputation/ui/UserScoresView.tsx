import { useState } from 'react';
import { clsx } from 'clsx';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { Pager } from '@shared/ui/Pager';
import { SearchInput } from '@shared/ui/form/fields';
import { Panel } from '@shared/ui/layout';
import { useDebouncedValue } from '@shared/hooks/use-debounced-value';
import { ROLE_LABELS } from '@shared/models/user.model';
import type { AdminUserItem, UserSort } from '@shared/models/admin.model';
import { useUserList } from '@features/users/libs/use-users';
import { UserScorePanel } from './UserScorePanel';

const PAGE_SIZE = 20;
type RoleFilter = 'all' | 'student' | 'lecturer';

// Nhãn theo cùng ngưỡng 90/70/50 của BE
function scoreTone(points: number) {
  if (points >= 90) return 'text-success';
  if (points >= 70) return 'text-main';
  if (points >= 50) return 'text-warning';
  return 'text-danger';
}

const COLUMNS: Column<AdminUserItem>[] = [
  {
    key: 'user',
    header: 'Người dùng',
    cell: (u) => (
      <span className="min-w-0">
        <span className="block truncate font-medium text-main">{u.fullName ?? u.email}</span>
        <span className="mt-0.5 block truncate text-[13px] text-muted">
          {ROLE_LABELS[u.role]}, {u.email}
        </span>
      </span>
    ),
  },
  {
    key: 'flag',
    header: '',
    cell: (u) => (u.belowWarning ? <Chip tone="danger">Dưới ngưỡng cảnh báo</Chip> : null),
  },
  {
    key: 'score',
    header: 'Điểm',
    align: 'right',
    cell: (u) => <span className={clsx('text-[17px] font-bold tabular-nums', scoreTone(u.reputationPoint))}>{u.reputationPoint}</span>,
  },
];

// ============================================================
// UserScoresView - điểm uy tín của mọi SV/GV, bấm để xem lịch sử sự kiện của người đó
// ============================================================
export function UserScoresView() {
  const [keyword, setKeyword] = useState('');
  const [role, setRole] = useState<RoleFilter>('all');
  const [sort, setSort] = useState<UserSort>('reputation_asc');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const q = useDebouncedValue(keyword);

  const { users, total, isLoading, isFetching, errorMessage } = useUserList({
    q,
    role: role === 'all' ? undefined : role,
    status: 'active',
    sort,
    page,
    limit: PAGE_SIZE,
  });
  // Bảo vệ/Admin không có điểm uy tín thực chất - lọc khỏi danh sách "Tất cả"
  const rows = role === 'all' ? users.filter((u) => u.role === 'student' || u.role === 'lecturer') : users;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput value={keyword} onChange={(v) => (setKeyword(v), setPage(1))} placeholder="Tên, email, MSSV…" className="w-full sm:w-[240px]" />
          <SegmentedControl
            value={role}
            onChange={(v) => (setRole(v), setPage(1))}
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'student', label: 'Sinh viên' },
              { value: 'lecturer', label: 'Giảng viên' },
            ]}
          />
          <SegmentedControl
            value={sort}
            onChange={(v) => (setSort(v), setPage(1))}
            options={[
              { value: 'reputation_asc', label: 'Thấp trước' },
              { value: 'reputation_desc', label: 'Cao trước' },
            ]}
          />
        </div>
        <ErrorBanner message={errorMessage} />
        <DataTable
          columns={COLUMNS}
          rows={rows}
          rowKey={(u) => u.id}
          onRowClick={(u) => setSelectedId(u.id)}
          isLoading={isLoading}
          isFetching={isFetching}
          emptyText="Không có người dùng phù hợp."
          minWidth={480}
        />
        <Pager page={page} limit={PAGE_SIZE} total={total} onChange={setPage} />
      </div>

      <div className="min-w-0">
        {selectedId !== null ? (
          <UserScorePanel key={selectedId} userId={selectedId} onClose={() => setSelectedId(null)} />
        ) : (
          <Panel title="Chi tiết uy tín">
            <p className="text-[14px] leading-relaxed text-muted">Chọn một người dùng để xem điểm, số vi phạm 30 ngày và toàn bộ lịch sử sự kiện.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}
