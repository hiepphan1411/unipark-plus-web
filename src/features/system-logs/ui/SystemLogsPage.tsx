import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { useTranslation } from '@shared/config/i18n';
import { Panel, DataGrid, FilterBar, Icon } from '@shared/ui/layout';
import type { DataGridColumn, FilterConfig } from '@shared/ui/layout';
import { useQuery } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import type { SystemLog } from '../libs/system-logs.demo';

// ============================================================
// SystemLogsPage — Quản lý nhật ký hệ thống
// ============================================================
export function SystemLogsPage() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState<Record<string, string>>({});

  const { data: logsData, isLoading } = useQuery({
    queryKey: ['system-logs'],
    queryFn: () => http.get<any[]>('/system/logs'),
  });

  const DEMO_LOGS: SystemLog[] = (logsData || []).map((l: any) => ({
    id: l.id,
    time: l.time || new Date().toISOString(),
    actor: l.context || 'System',
    action: l.level === 'warn' ? 'gate_override' : l.level === 'error' ? 'system_error' : 'login',
    ipAddress: '192.168.1.x',
    details: l.message,
  }));

  const handleExport = async () => {
    try {
      const { data } = await http.get<any>('/system/reports/export');
      alert(`Export link: ${data.url}`);
    } catch (e) {
      console.error(e);
    }
  };

  const filterConfigs: FilterConfig[] = [
    {
      key: 'action',
      label: t('admin.logs.filterByAction'),
      type: 'select',
      options: [
        { value: 'login', label: t('admin.logs.actionLogin') },
        { value: 'gate_override', label: t('admin.logs.actionGateOverride') },
        { value: 'config_change', label: t('admin.logs.actionConfigChange') },
        { value: 'lock_account', label: t('admin.logs.actionLockAccount') },
        { value: 'system_error', label: t('admin.logs.actionSystemError') },
      ],
    },
    { key: 'search', label: t('common.search'), type: 'search', placeholder: t('admin.logs.actor') },
  ];

  const filtered = useMemo(() => {
    let result = DEMO_LOGS;
    if (filters.action) result = result.filter((v) => v.action === filters.action);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter((v) => v.actor.toLowerCase().includes(q) || v.details.toLowerCase().includes(q));
    }
    return result;
  }, [filters]);

  const columns = useMemo<DataGridColumn<SystemLog>[]>(
    () => [
      { key: 'time', header: t('admin.logs.timestamp'), accessor: (r) => r.time, sortable: true },
      { key: 'actor', header: t('admin.logs.actor'), accessor: (r) => r.actor, className: 'font-semibold text-main' },
      {
        key: 'action',
        header: t('admin.logs.action'),
        render: (r) => (
          <span className="text-muted">
            {t(`admin.logs.action${r.action.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('')}` as 'admin.logs.actionLogin')}
          </span>
        ),
      },
      { key: 'ip', header: t('admin.logs.ip'), accessor: (r) => r.ipAddress, className: 'font-mono text-xs text-muted' },
      { key: 'details', header: t('admin.logs.details'), accessor: (r) => r.details, className: 'text-xs' },
    ],
    [t],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <FilterBar
          filters={filterConfigs}
          values={filters}
          onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
        />
        <button onClick={handleExport} className="btn btn-secondary text-xs h-9">
          <Icon name="download" size={14} />
          {t('common.exportCsv')}
        </button>
      </div>

      <div className="flex gap-4 text-[10px] text-muted mb-2 px-2">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-warning"></span> {t('admin.logs.highlightManual')}</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-danger"></span> {t('admin.logs.highlightError')}</span>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-muted">Loading logs...</div>
      ) : (
        <Panel>
          <DataGrid
            columns={columns}
            data={filtered}
            rowKey={(r) => r.id}
            rowClassName={(r) => 
              r.action === 'system_error' ? 'bg-danger/5 text-danger' : 
              r.action === 'gate_override' ? 'bg-warning/5 text-warning-dark' : ''
            }
          />
        </Panel>
      )}
    </div>
  );
}
