import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { useTranslation } from '@shared/config/i18n';
import { Panel, DataGrid, StatusBadge, Drawer, FilterBar, Icon } from '@shared/ui/layout';
import type { DataGridColumn, FilterConfig } from '@shared/ui/layout';
import { useQuery } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import type { ReputationLog } from '../libs/reputation.demo';

// ============================================================
// ReputationPage — Quản lý điểm uy tín
// ============================================================
export function ReputationPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('logs');

  const { data: logsData, isLoading: isLoadingLogs } = useQuery({
    queryKey: ['reputation-logs'],
    queryFn: () => http.get<any[]>('/reputation/logs'),
  });

  const DEMO_REPUTATION_LOGS: ReputationLog[] = (logsData || []).map((l: any) => ({
    id: l.id,
    time: l.time || new Date().toISOString(),
    userName: l.userName || 'N/A',
    eventType: l.eventType,
    pointChange: l.pointChange,
    totalAfter: l.totalAfter,
    handler: l.handler,
  }));

  const tabs = [
    { id: 'logs', label: t('admin.reputation.tabLogs'), icon: 'fileText' as const },
    { id: 'appeals', label: t('admin.reputation.tabAppeals'), icon: 'alert' as const },
  ];

  const logColumns = useMemo<DataGridColumn<ReputationLog>[]>(
    () => [
      { key: 'time', header: t('admin.reputation.eventTime'), accessor: (r) => r.time, sortable: true },
      { key: 'user', header: t('admin.reputation.user'), accessor: (r) => r.userName, className: 'font-semibold text-main' },
      {
        key: 'eventType',
        header: t('admin.reputation.eventType'),
        render: (r) => (
          <span className="text-muted">
            {r.eventType === 'violation' ? 'Vi phạm nội quy' : r.eventType === 'appeal_won' ? 'Khiếu nại thành công' : 'Đậu xe đúng quy định'}
          </span>
        ),
      },
      {
        key: 'point',
        header: t('admin.reputation.pointChange'),
        render: (r) => (
          <span className={clsx('font-bold', r.pointChange > 0 ? 'text-success' : 'text-danger')}>
            {r.pointChange > 0 ? '+' : ''}{r.pointChange}
          </span>
        ),
      },
      { key: 'total', header: t('admin.reputation.totalAfter'), render: (r) => <span className="font-semibold">{r.totalAfter}</span> },
      { key: 'handler', header: t('admin.reputation.handler'), accessor: (r) => r.handler, className: 'text-xs text-muted' },
    ],
    [t],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-center">
        <div className="inline-flex rounded-xl border border-subtle bg-surface p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold',
                'transition-all duration-200 ease-expo',
                activeTab === tab.id
                  ? 'bg-ink text-on-ink shadow-sm'
                  : 'text-muted hover:text-main hover:bg-accent',
              )}
            >
              <Icon name={tab.icon} size={16} strokeWidth={1.8} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'logs' && (
        isLoadingLogs ? (
          <div className="p-8 text-center text-muted">Loading logs...</div>
        ) : (
          <Panel className="animate-fade-in-up">
            <DataGrid
              columns={logColumns}
              data={DEMO_REPUTATION_LOGS}
              rowKey={(r) => r.id}
            />
          </Panel>
        )
      )}

      {activeTab === 'escalations' && (
        <div className="animate-fade-in-up">
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger">
            <Icon name="alert" size={20} className="shrink-0" />
            <p>{t('admin.reputation.escalationNote')}</p>
          </div>
          <Panel>
            <div className="flex flex-col items-center gap-3 py-10 text-center text-muted">
              <Icon name="check" size={32} className="text-success" />
              <p>Không có khiếu nại leo thang nào cần xử lý.</p>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}
