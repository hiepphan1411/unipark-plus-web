import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { useTranslation, formatCurrency } from '@shared/config/i18n';
import { Panel, DataGrid, StatusBadge, ConfirmDialog, Icon } from '@shared/ui/layout';
import type { DataGridColumn } from '@shared/ui/layout';
import { useQuery } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import type { PricingRule, MonthlyPackage } from '../libs/pricing.demo';

// ============================================================
// PricingPage — Quản lý bảng giá theo lượt và gói tháng
// ============================================================
export function PricingPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('session');
  const [addPackageOpen, setAddPackageOpen] = useState(false);

  const { data: pricingRules, isLoading: rulesLoading } = useQuery({
    queryKey: ['pricing-rules'],
    queryFn: () => http.get<PricingRule[]>('/config/pricing-rules'),
  });

  const DEMO_PRICING = pricingRules || [];
  // Tạm thời dùng mock data cho packages cho đến khi có API /payment/packages
  const DEMO_PACKAGES: MonthlyPackage[] = [
    { id: 1, name: 'Gói Sinh Viên (Xe máy 30 ngày)', vehicleType: 'motorcycle', price: 120000, days: 30, targetRole: 'student', status: 'active' },
    { id: 2, name: 'Gói Giảng Viên (Xe máy 30 ngày)', vehicleType: 'motorcycle', price: 100000, days: 30, targetRole: 'lecturer', status: 'active' },
    { id: 3, name: 'Gói Giảng Viên (Ô tô 30 ngày)', vehicleType: 'car', price: 450000, days: 30, targetRole: 'lecturer', status: 'active' },
    { id: 4, name: 'Khuyến mãi Hè (Xe máy 60 ngày)', vehicleType: 'motorcycle', price: 200000, days: 60, targetRole: 'student', status: 'inactive' },
  ];

  const tabs = [
    { id: 'session', label: t('admin.pricing.tabPerSession'), icon: 'clock' as const },
    { id: 'monthly', label: t('admin.pricing.tabMonthly'), icon: 'calendar' as const },
  ];

  const pricingColumns = useMemo<DataGridColumn<PricingRule>[]>(
    () => [
      {
        key: 'vehicleType',
        header: t('admin.pricing.vehicleType'),
        render: (r) => (
          <span className="flex items-center gap-2 font-semibold text-main">
            <Icon name={r.vehicleType === 'car' ? 'car' : 'bike'} size={18} className="text-muted" />
            {t(`admin.pricing.${r.vehicleType}`)}
          </span>
        ),
      },
      {
        key: 'basePrice',
        header: t('admin.pricing.basePrice'),
        render: (r) => <span className="font-semibold text-brand">{formatCurrency(r.basePrice)}</span>,
      },
      {
        key: 'maxHours',
        header: t('admin.pricing.maxHours'),
        render: (r) => `${r.maxHours}h`,
      },
      {
        key: 'overtimeFee',
        header: t('admin.pricing.overtimeFee'),
        render: (r) => <span className="text-danger">+{formatCurrency(r.overtimeFee)}</span>,
      },
      {
        key: 'preview',
        header: t('admin.pricing.feePreview'),
        render: (r) => {
          const sampleHours = r.maxHours + 2;
          const fee = r.basePrice + 2 * r.overtimeFee;
          return (
            <span className="text-xs text-muted">
              {t('admin.pricing.feeExample', { hours: sampleHours, fee: formatCurrency(fee) })}
            </span>
          );
        },
      },
    ],
    [t],
  );

  const packageColumns = useMemo<DataGridColumn<MonthlyPackage>[]>(
    () => [
      { key: 'name', header: t('admin.pricing.packageName'), accessor: (r) => r.name, className: 'font-semibold text-main' },
      {
        key: 'vehicleType',
        header: t('admin.pricing.vehicleType'),
        render: (r) => (
          <span className="flex items-center gap-1.5 text-muted">
            <Icon name={r.vehicleType === 'car' ? 'car' : 'bike'} size={16} />
            {t(`admin.pricing.${r.vehicleType}`)}
          </span>
        ),
      },
      {
        key: 'targetRole',
        header: t('admin.pricing.packageTarget'),
        render: (r) => <StatusBadge tone="neutral" size="sm">{t(`roles.${r.targetRole}`)}</StatusBadge>,
      },
      { key: 'days', header: t('admin.pricing.packageDays'), render: (r) => `${r.days} ngày` },
      {
        key: 'price',
        header: t('admin.pricing.packagePrice'),
        render: (r) => <span className="font-semibold text-brand">{formatCurrency(r.price)}</span>,
      },
      {
        key: 'status',
        header: t('common.status'),
        render: (r) => (
          <StatusBadge tone={r.status === 'active' ? 'success' : 'neutral'} dot>
            {r.status === 'active' ? t('admin.pricing.onSale') : t('admin.pricing.discontinued')}
          </StatusBadge>
        ),
      },
    ],
    [t],
  );

  if (rulesLoading) return <div className="p-8 text-center text-muted">Loading pricing rules...</div>;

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

      {activeTab === 'session' && (
        <Panel className="animate-fade-in-up">
          <DataGrid
            columns={pricingColumns}
            data={DEMO_PRICING}
            rowKey={(r) => r.id}
            pageSize={0}
          />
        </Panel>
      )}

      {activeTab === 'monthly' && (
        <Panel
          className="animate-fade-in-up"
          aside={
            <button
              onClick={() => setAddPackageOpen(true)}
              className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
            >
              <Icon name="plus" size={16} strokeWidth={2} />
              {t('admin.pricing.addPackage')}
            </button>
          }
        >
          <DataGrid
            columns={packageColumns}
            data={DEMO_PACKAGES}
            rowKey={(r) => r.id}
          />
        </Panel>
      )}
      <ConfirmDialog
        open={addPackageOpen}
        title={t('admin.pricing.addPackage')}
        confirmLabel={t('common.save')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => setAddPackageOpen(false)}
        onCancel={() => setAddPackageOpen(false)}
      >
        <div className="flex flex-col gap-4 py-2">
          <div>
            <label className="form-label">{t('admin.pricing.packageName')}</label>
            <input type="text" className="input-field" placeholder="Ví dụ: Gói 1 tháng (Ô tô)" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">{t('admin.pricing.packageDays')}</label>
              <input type="number" className="input-field" defaultValue={30} />
            </div>
            <div>
              <label className="form-label">{t('admin.pricing.packagePrice')}</label>
              <input type="number" className="input-field" placeholder="Ví dụ: 150000" />
            </div>
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}
