import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { useTranslation } from '@shared/config/i18n';
import { Panel, DataGrid, StatusBadge, FilterBar, Drawer, Icon, StatCard } from '@shared/ui/layout';
import type { DataGridColumn, FilterConfig } from '@shared/ui/layout';
import { useQuery } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import { SESSION_STATS } from '../libs/active-sessions.demo';
import type { ActiveSession } from '../libs/active-sessions.demo';

// ============================================================
// ActiveSessionsPage — Quản lý phiên giữ xe hiện tại
// ============================================================
export function ActiveSessionsPage() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<ActiveSession | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const { data: sessionsData, isLoading } = useQuery({
    queryKey: ['active-sessions'],
    queryFn: () => http.get<any[]>('/vehicle-checkin/parking-sessions/active'),
  });

  const DEMO_ACTIVE_SESSIONS: ActiveSession[] = (sessionsData || []).map((s: any) => ({
    id: s.id,
    plate: s.plate,
    ownerName: s.type === 'guest' ? 'Khách vãng lai' : 'Chủ xe',
    userType: s.type,
    slot: 'N/A', // TODO: backend chưa có slot cho từng xe đang đỗ
    entryTime: s.entryTime || new Date().toISOString(),
    paymentType: s.type === 'guest' ? 'per_session' : 'monthly',
    reputationScore: 100,
  }));

  const filterConfigs: FilterConfig[] = [
    {
      key: 'type',
      label: t('admin.sessions.userType'),
      type: 'select',
      options: [
        { value: 'student', label: t('roles.student') },
        { value: 'lecturer', label: t('roles.lecturer') },
        { value: 'guest', label: t('roles.guest') },
      ],
    },
    { key: 'search', label: t('common.search'), type: 'search', placeholder: t('guard.dashboard.plate') },
  ];

  const filtered = useMemo(() => {
    let result = DEMO_ACTIVE_SESSIONS;
    if (filters.type) result = result.filter((v) => v.userType === filters.type);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter((v) => v.plate.toLowerCase().includes(q) || v.ownerName.toLowerCase().includes(q));
    }
    return result;
  }, [filters]);

  const columns = useMemo<DataGridColumn<ActiveSession>[]>(
    () => [
      { key: 'plate', header: t('admin.sessions.plate'), accessor: (r) => r.plate, className: 'font-mono font-bold text-main' },
      { key: 'owner', header: t('admin.sessions.ownerName'), accessor: (r) => r.ownerName },
      {
        key: 'type',
        header: t('admin.sessions.userType'),
        render: (r) => (
          <StatusBadge tone={r.userType === 'guest' ? 'warning' : r.userType === 'lecturer' ? 'success' : 'info'} size="sm">
            {t(`roles.${r.userType}`)}
          </StatusBadge>
        ),
      },
      { key: 'slot', header: t('admin.sessions.slot'), accessor: (r) => r.slot, className: 'font-mono' },
      { key: 'entry', header: t('admin.sessions.entryTime'), accessor: (r) => r.entryTime.split(' ')[1] ?? r.entryTime, sortable: true },
      {
        key: 'payment',
        header: t('admin.sessions.paymentType'),
        render: (r) => (
          <span className="text-xs text-muted">
            {t(`admin.sessions.${r.paymentType}`)}
          </span>
        ),
      },
    ],
    [t],
  );

  const capacityPct = (SESSION_STATS.currentlyParked / SESSION_STATS.totalCapacity) * 100;

  return (
    <div className="flex flex-col gap-5">
      {/* Overview StatCard with progress bar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon="car"
          label={t('admin.sessions.currentlyParked')}
          value={`${SESSION_STATS.currentlyParked} / ${SESSION_STATS.totalCapacity}`}
          tone={capacityPct > 90 ? 'danger' : capacityPct > 70 ? 'warning' : 'brand'}
          aside={
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-accent">
              <div
                className={clsx('h-full transition-[width] duration-700 ease-expo', capacityPct > 90 ? 'bg-danger' : capacityPct > 70 ? 'bg-warning' : 'bg-brand')}
                style={{ width: `${capacityPct}%` }}
              />
            </div>
          }
        />
      </div>

      <FilterBar
        filters={filterConfigs}
        values={filters}
        onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
      />

      {isLoading ? (
        <div className="p-8 text-center text-muted">Loading active sessions...</div>
      ) : (
        <Panel>
          <DataGrid
            columns={columns}
            data={filtered}
            rowKey={(r) => r.id}
            onRowClick={setSelected}
          />
        </Panel>
      )}

      {/* Drawer chi tiết phiên gửi */}
      <Drawer
        open={!!selected}
        title={selected ? `${t('admin.sessions.plate')} ${selected.plate}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="flex flex-col gap-5 animate-fade-in-up">
            {/* Ảnh lúc vào */}
            <div>
              <p className="mb-2 text-xs font-semibold text-muted">{t('admin.sessions.entryPhoto')}</p>
              <div className="flex aspect-video items-center justify-center rounded-xl border border-subtle bg-accent">
                <Icon name="camera" size={40} className="text-muted/30" />
              </div>
            </div>

            {/* Thông tin chủ xe */}
            <div>
              <p className="mb-2 text-xs font-semibold text-muted">{t('guard.violation.vehicleInfo')}</p>
              <div className="flex flex-col gap-2 rounded-xl border border-subtle bg-accent p-3">
                <Row label={t('admin.sessions.ownerName')} value={selected.ownerName} />
                <Row label={t('admin.sessions.userType')} value={t(`roles.${selected.userType}`)} />
                <Row label={t('admin.sessions.paymentType')} value={t(`admin.sessions.${selected.paymentType}`)} />
                <Row
                  label={t('admin.sessions.reputationScore')}
                  value={`${selected.reputationScore}/100`}
                  danger={selected.reputationScore < 50}
                />
              </div>
            </div>

            {/* Thông tin RFID nếu có */}
            {selected.userType !== 'guest' && (
              <div>
                <p className="mb-2 text-xs font-semibold text-muted">{t('admin.sessions.rfidInfo')}</p>
                <div className="flex items-center gap-3 rounded-xl border border-subtle bg-accent p-3">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-surface text-brand">
                    <Icon name="tag" size={20} strokeWidth={1.5} />
                  </span>
                  <div>
                    <p className="font-mono text-sm font-semibold text-main">04:12:3A:4B:5C:6D</p>
                    <p className="text-xs text-muted">RFID Tag ID</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}

function Row({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-muted">{label}</span>
      <span className={clsx('font-semibold', danger ? 'text-danger' : 'text-body')}>{value}</span>
    </div>
  );
}
