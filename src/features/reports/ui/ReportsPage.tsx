import { useState } from 'react';
import { clsx } from 'clsx';
import { useTranslation } from '@shared/config/i18n';
import { Panel, Icon } from '@shared/ui/layout';

// ============================================================
// ReportsPage — Xuất báo cáo thống kê
// ============================================================
export function ReportsPage() {
  const { t } = useTranslation();
  const [reportType, setReportType] = useState('revenue');
  const [dateRange, setDateRange] = useState('month');

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <Panel title={t('admin.reports.generateReport')} icon="pieChart">
        <div className="flex flex-col gap-6 p-2">
          {/* Chọn loại báo cáo */}
          <div>
            <label className="form-label">{t('admin.reports.reportType')}</label>
            <div className="grid gap-3 sm:grid-cols-2">
              <ReportOption
                icon="creditCard"
                title={t('admin.reports.typeRevenue')}
                desc={t('admin.reports.typeRevenueDesc')}
                active={reportType === 'revenue'}
                onClick={() => setReportType('revenue')}
              />
              <ReportOption
                icon="barChart"
                title={t('admin.reports.typeUsage')}
                desc={t('admin.reports.typeUsageDesc')}
                active={reportType === 'usage'}
                onClick={() => setReportType('usage')}
              />
              <ReportOption
                icon="alert"
                title={t('admin.reports.typeViolation')}
                desc={t('admin.reports.typeViolationDesc')}
                active={reportType === 'violation'}
                onClick={() => setReportType('violation')}
              />
              <ReportOption
                icon="users"
                title={t('admin.reports.typeUsers')}
                desc={t('admin.reports.typeUsersDesc')}
                active={reportType === 'users'}
                onClick={() => setReportType('users')}
              />
            </div>
          </div>

          {/* Chọn thời gian */}
          <div>
            <label className="form-label">{t('admin.reports.dateRange')}</label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="input-field w-full sm:w-[200px]"
            >
              <option value="today">{t('admin.reports.rangeToday')}</option>
              <option value="week">{t('admin.reports.rangeWeek')}</option>
              <option value="month">{t('admin.reports.rangeMonth')}</option>
              <option value="year">{t('admin.reports.rangeYear')}</option>
              <option value="custom">{t('admin.reports.rangeCustom')}</option>
            </select>
          </div>

          {/* Custom Date (nếu chọn) */}
          {dateRange === 'custom' && (
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="form-label">{t('admin.reports.startDate')}</label>
                <input type="date" className="input-field w-full" />
              </div>
              <div className="flex-1">
                <label className="form-label">{t('admin.reports.endDate')}</label>
                <input type="date" className="input-field w-full" />
              </div>
            </div>
          )}

          <div className="divider" />

          {/* Nút Xuất */}
          <div className="flex gap-3 justify-end">
            <button type="button" className="btn btn-secondary">
              <Icon name="printer" size={16} />
              {t('common.print')}
            </button>
            <button type="button" className="btn btn-primary">
              <Icon name="download" size={16} />
              {t('common.exportCsv')}
            </button>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function ReportOption({ icon, title, desc, active, onClick }: { icon: any; title: string; desc: string; active: boolean; onClick: () => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      className={clsx(
        'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all duration-200 ease-expo hover:-translate-y-px',
        active ? 'border-brand bg-brand-soft shadow-sm ring-1 ring-brand' : 'border-subtle bg-surface hover:border-strong'
      )}
    >
      <div className={clsx('mt-0.5 shrink-0 rounded-lg p-2', active ? 'bg-brand text-white' : 'bg-accent text-muted')}>
        <Icon name={icon} size={20} strokeWidth={1.5} />
      </div>
      <div>
        <h4 className={clsx('text-sm font-bold', active ? 'text-brand' : 'text-main')}>{title}</h4>
        <p className={clsx('mt-1 text-xs', active ? 'text-brand/80' : 'text-muted')}>{desc}</p>
      </div>
    </div>
  );
}
