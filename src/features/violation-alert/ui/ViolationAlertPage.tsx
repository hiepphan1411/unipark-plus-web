import { useState, useMemo } from 'react';
import { useTranslation } from '@shared/config/i18n';
import { Panel, DataGrid, StatusBadge, FilterBar, Drawer, Icon } from '@shared/ui/layout';
import type { DataGridColumn, FilterConfig } from '@shared/ui/layout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import type { ViolationAlert } from '../libs/violation-alert.demo';

// ============================================================
// ViolationAlertPage — Xử lý cảnh báo vi phạm (AI Vision)
// ============================================================
export function ViolationAlertPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<ViolationAlert | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const { data: violationsData, isLoading } = useQuery({
    queryKey: ['security-incidents'],
    queryFn: () => http.get<any[]>('/security/incidents'),
  });

  const DEMO_VIOLATIONS: ViolationAlert[] = (violationsData || []).map((v: any) => ({
    id: v.id,
    slot: v.slot || 'N/A',
    plate: v.plate || 'N/A',
    level: v.level,
    time: v.createdAt || new Date().toISOString(),
    status: v.status === 'resolved' ? 'confirmed' : 'pending',
    type: v.type,
    ownerName: v.description || 'N/A',
    ownerEmail: 'N/A',
    ownerReputation: 100,
  }));

  const resolveMutation = useMutation({
    mutationFn: (id: number) => http.patch(`/security/incidents/${id}/resolve`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security-incidents'] });
      setSelected(null);
    },
  });

  const filterConfigs: FilterConfig[] = [
    {
      key: 'level',
      label: t('guard.violation.filterByLevel'),
      type: 'select',
      options: [
        { value: 'light', label: t('guard.violation.levelLight') },
        { value: 'medium', label: t('guard.violation.levelMedium') },
        { value: 'severe', label: t('guard.violation.levelSevere') },
      ],
    },
    {
      key: 'status',
      label: t('guard.violation.filterByStatus'),
      type: 'select',
      options: [
        { value: 'pending', label: t('guard.violation.statusPending') },
        { value: 'confirmed', label: t('guard.violation.statusConfirmed') },
        { value: 'false', label: t('guard.violation.statusFalse') },
      ],
    },
    { key: 'search', label: t('common.search'), type: 'search', placeholder: t('guard.dashboard.plate') },
  ];

  const filtered = useMemo(() => {
    let result = DEMO_VIOLATIONS;
    if (filters.level) result = result.filter((v) => v.level === filters.level);
    if (filters.status) result = result.filter((v) => v.status === filters.status);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter((v) => v.plate.toLowerCase().includes(q) || v.slot.toLowerCase().includes(q));
    }
    return result;
  }, [filters]);

  const columns = useMemo<DataGridColumn<ViolationAlert>[]>(
    () => [
      { key: 'time', header: t('guard.violation.time'), accessor: (r) => r.time.split(' ')[1] ?? r.time, sortable: true },
      { key: 'slot', header: t('guard.violation.slot'), accessor: (r) => r.slot, className: 'font-mono' },
      { key: 'plate', header: t('guard.dashboard.plate'), accessor: (r) => r.plate, className: 'font-mono font-semibold' },
      {
        key: 'level',
        header: t('guard.violation.level'),
        render: (r) => {
          const tone = r.level === 'severe' ? 'danger' : r.level === 'medium' ? 'warning' : 'success';
          const label = r.level === 'severe' ? t('guard.violation.levelSevere') : r.level === 'medium' ? t('guard.violation.levelMedium') : t('guard.violation.levelLight');
          return <StatusBadge tone={tone} dot>{label}</StatusBadge>;
        },
      },
      {
        key: 'status',
        header: t('common.status'),
        render: (r) => {
          const tone = r.status === 'confirmed' ? 'danger' : r.status === 'false' ? 'neutral' : 'warning';
          const label = r.status === 'confirmed' ? t('guard.violation.statusConfirmed') : r.status === 'false' ? t('guard.violation.statusFalse') : t('guard.violation.statusPending');
          return <StatusBadge tone={tone}>{label}</StatusBadge>;
        },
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
        <div className="p-8 text-center text-muted">Loading incidents...</div>
      ) : (
        <Panel>
          <DataGrid
            columns={columns}
            data={filtered}
            rowKey={(r) => r.id}
            onRowClick={(r) => setSelected(r)}
            rowClassName={(r) => r.status === 'pending' ? 'bg-warning/5' : ''}
            pageSize={0}
          />
        </Panel>
      )}

      {/* Drawer chi tiết */}
      <Drawer
        open={!!selected}
        title={selected ? `${t('guard.violation.slot')} ${selected.slot}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="flex flex-col gap-5 animate-fade-in-up">
            {/* Ảnh minh chứng */}
            <div>
              <p className="mb-2 text-xs font-semibold text-muted">{t('guard.violation.evidence')}</p>
              <div className="flex aspect-video items-center justify-center rounded-xl border border-subtle bg-accent">
                <Icon name="camera" size={40} className="text-muted/30" />
              </div>
            </div>

            {/* Thông tin xe */}
            <div>
              <p className="mb-2 text-xs font-semibold text-muted">{t('guard.violation.vehicleInfo')}</p>
              <div className="flex flex-col gap-2 rounded-xl border border-subtle bg-accent p-3">
                <Row label={t('guard.dashboard.plate')} value={selected.plate} mono />
                <Row label={t('guard.violation.owner')} value={selected.ownerName} />
                <Row label="Email" value={selected.ownerEmail} />
                <Row label={t('admin.sessions.reputationScore')} value={`${selected.ownerReputation}/100`} />
              </div>
            </div>

            {/* Nút hành động — chỉ hiện khi còn pending */}
            {selected.status === 'pending' && (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => resolveMutation.mutate(selected.id)}
                  disabled={resolveMutation.isPending}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-danger px-4 py-3 text-sm font-semibold text-white
                             shadow-sm transition-all duration-200 hover:-translate-y-px hover:bg-danger/90 disabled:opacity-50"
                >
                  <Icon name="check" size={16} strokeWidth={2} />
                  {resolveMutation.isPending ? 'Đang xử lý...' : t('guard.violation.confirmViolation')}
                </button>
                <button
                  type="button"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-subtle bg-surface px-4 py-3 text-sm font-semibold text-body
                             transition-all duration-200 hover:bg-accent"
                >
                  <Icon name="close" size={16} strokeWidth={2} />
                  {t('guard.violation.markFalse')}
                </button>
                <button
                  type="button"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-subtle bg-surface px-4 py-3 text-sm font-semibold text-warning
                             transition-all duration-200 hover:bg-warning/10"
                >
                  <Icon name="bell" size={16} strokeWidth={2} />
                  {t('guard.violation.remoteWarn')}
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-muted">{label}</span>
      <span className={`font-semibold text-body ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}
