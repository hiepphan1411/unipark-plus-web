import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { useTranslation, formatDate } from '@shared/config/i18n';
import { Panel, DataGrid, StatusBadge, FilterBar, Drawer, Icon } from '@shared/ui/layout';
import type { DataGridColumn, FilterConfig } from '@shared/ui/layout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import type { UserDetail } from '../libs/user-management.demo';

// ============================================================
// UserManagementPage — Quản lý người dùng toàn hệ thống
// ============================================================
export function UserManagementPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<UserDetail | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [lockReason, setLockReason] = useState('');

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => http.get<any[]>('/auth/users'),
  });

  const DEMO_USERS: UserDetail[] = (usersData || []).map((u: any) => ({
    id: u.id,
    fullName: u.fullName || 'No Name',
    email: u.email,
    role: u.role,
    reputationPoint: u.reputationPoint ?? 100,
    registeredAt: u.createdAt || new Date().toISOString(),
    status: u.role === 'guard' ? 'locked' : 'active', // temp mapping
  }));

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number, status: string }) => 
      http.patch(`/auth/users/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setSelected(null);
      setLockReason('');
    },
  });

  const filterConfigs: FilterConfig[] = [
    {
      key: 'role',
      label: t('admin.users.filterByRole'),
      type: 'select',
      options: [
        { value: 'student', label: t('roles.student') },
        { value: 'lecturer', label: t('roles.lecturer') },
        { value: 'security', label: t('roles.security') },
        { value: 'admin', label: t('roles.admin') },
      ],
    },
    {
      key: 'status',
      label: t('admin.users.filterByStatus'),
      type: 'select',
      options: [
        { value: 'active', label: t('common.active') },
        { value: 'locked', label: t('common.locked') },
      ],
    },
    { key: 'search', label: t('common.search'), type: 'search', placeholder: t('admin.users.searchPlaceholder') },
  ];

  const filtered = useMemo(() => {
    let result = DEMO_USERS;
    if (filters.role) result = result.filter((v) => v.role === filters.role);
    if (filters.status) result = result.filter((v) => v.status === filters.status);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter((v) => v.fullName.toLowerCase().includes(q) || v.email.toLowerCase().includes(q));
    }
    return result;
  }, [filters]);

  const columns = useMemo<DataGridColumn<UserDetail>[]>(
    () => [
      { key: 'name', header: t('admin.users.fullName'), accessor: (r) => r.fullName, className: 'font-semibold text-main' },
      { key: 'email', header: t('admin.users.email'), accessor: (r) => r.email, className: 'text-muted' },
      {
        key: 'role',
        header: t('admin.users.role'),
        render: (r) => {
          const tone = r.role === 'admin' ? 'danger' : r.role === 'security' ? 'warning' : r.role === 'lecturer' ? 'success' : 'info';
          return <StatusBadge tone={tone} size="sm">{t(`roles.${r.role}`)}</StatusBadge>;
        },
      },
      {
        key: 'reputation',
        header: t('admin.users.reputationPoint'),
        render: (r) => (
          <span className={clsx('font-semibold', r.reputationPoint < 50 ? 'text-danger' : 'text-body')}>
            {r.reputationPoint}
          </span>
        ),
      },
      { key: 'registered', header: t('admin.users.registeredAt'), render: (r) => formatDate(r.registeredAt) },
      {
        key: 'status',
        header: t('admin.users.accountStatus'),
        render: (r) => (
          <StatusBadge tone={r.status === 'active' ? 'success' : 'danger'} dot>
            {t(`common.${r.status}`)}
          </StatusBadge>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="flex flex-col gap-5">
      <FilterBar
        filters={filterConfigs}
        values={filters}
        onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
      />

      {isLoading ? (
        <div className="p-8 text-center text-muted">Loading users...</div>
      ) : (
        <Panel>
          <DataGrid
            columns={columns}
            data={filtered}
            rowKey={(r) => r.id}
            onRowClick={(r) => { setSelected(r); setLockReason(''); }}
          />
        </Panel>
      )}

      <Drawer
        open={!!selected}
        title={t('admin.users.userDetail')}
        onClose={() => setSelected(null)}
        width="max-w-md"
      >
        {selected && (
          <div className="flex flex-col gap-6 animate-fade-in-up pb-10">
            {/* Header info */}
            <div className="flex items-center gap-4">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-soft text-2xl font-bold text-brand">
                {selected.fullName.charAt(0)}
              </span>
              <div>
                <h3 className="text-lg font-bold text-main">{selected.fullName}</h3>
                <p className="text-sm text-muted">{selected.email}</p>
                <div className="mt-2">
                  <StatusBadge tone={selected.status === 'active' ? 'success' : 'danger'} dot size="sm">
                    {t(`common.${selected.status}`)}
                  </StatusBadge>
                </div>
              </div>
            </div>

            {/* Thông tin uy tín */}
            <div className="rounded-xl border border-subtle bg-surface p-4 shadow-sm">
              <p className="mb-3 text-xs font-semibold text-muted">{t('admin.users.reputationChart')}</p>
              <div className="flex items-center gap-4">
                <div className="relative h-16 w-16 shrink-0">
                  <svg viewBox="0 0 36 36" className={clsx('h-16 w-16', selected.reputationPoint < 50 ? 'text-danger' : 'text-brand')}>
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.2"
                      strokeWidth="3"
                    />
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeDasharray={`${selected.reputationPoint}, 100`}
                      className="animate-[spin_1s_ease-out_forwards]"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-bold text-main">{selected.reputationPoint}</span>
                  </div>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  {selected.reputationPoint < 50 
                    ? 'Điểm uy tín thấp. Tài khoản có nguy cơ bị khóa nếu tiếp tục vi phạm.' 
                    : 'Điểm uy tín tốt. Người dùng tuân thủ các quy định bãi giữ xe.'}
                </p>
              </div>
            </div>

            {/* Action Lock/Unlock */}
            <div className="rounded-xl border border-subtle bg-accent p-4">
              {selected.status === 'active' ? (
                <div className="flex flex-col gap-3">
                  <label className="text-xs font-semibold text-danger">
                    <Icon name="alert" size={14} className="inline mr-1" />
                    {t('admin.users.lockAccount')}
                  </label>
                  <textarea
                    value={lockReason}
                    onChange={(e) => setLockReason(e.target.value)}
                    placeholder={t('admin.users.lockReasonRequired')}
                    className="input-field min-h-[60px] resize-none text-sm"
                  />
                  <button
                    type="button"
                    disabled={!lockReason.trim() || updateStatusMutation.isPending}
                    onClick={() => updateStatusMutation.mutate({ id: selected.id, status: 'locked' })}
                    className="btn bg-danger text-white hover:bg-danger/90 disabled:opacity-50"
                  >
                    {t('admin.users.lockAccount')}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <p className="text-sm font-medium text-danger">Tài khoản này đang bị khóa.</p>
                  <button 
                    type="button" 
                    className="btn btn-secondary w-full"
                    disabled={updateStatusMutation.isPending}
                    onClick={() => updateStatusMutation.mutate({ id: selected.id, status: 'active' })}
                  >
                    {t('admin.users.unlockAccount')}
                  </button>
                </div>
              )}
            </div>

          </div>
        )}
      </Drawer>
    </div>
  );
}
