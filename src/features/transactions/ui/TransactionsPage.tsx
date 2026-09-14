import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { useTranslation, formatCurrency } from '@shared/config/i18n';
import { Panel, DataGrid, StatusBadge, StatCard, FilterBar, Drawer } from '@shared/ui/layout';
import type { DataGridColumn, FilterConfig } from '@shared/ui/layout';
import { useQuery } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import { TX_STATS } from '../libs/transactions.demo';
import type { Transaction } from '../libs/transactions.demo';

// ============================================================
// TransactionsPage — Quản lý giao dịch tài chính
// ============================================================
export function TransactionsPage() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const { data: transactionsRes, isLoading } = useQuery({
    queryKey: ['admin-transactions'],
    queryFn: () => http.get<any>('/payment/admin/transactions'),
  });

  const DEMO_TRANSACTIONS: Transaction[] = (transactionsRes?.data || []).map((t: any) => ({
    id: t.id,
    txId: t.referenceCode || `TX-${t.id}`,
    userName: `User #${t.userId}`,
    type: t.type?.toLowerCase() || 'topup',
    amount: parseFloat(t.amount) || 0,
    time: t.createdAt || new Date().toISOString(),
    status: t.status?.toLowerCase() || 'pending',
    sepayRef: t.sepayTransactionId,
    sepayPayload: null, // or whatever available
  }));

  const filterConfigs: FilterConfig[] = [
    {
      key: 'type',
      label: t('admin.transactions.txType'),
      type: 'select',
      options: [
        { value: 'topup', label: t('admin.transactions.typeTopup') },
        { value: 'deduct', label: t('admin.transactions.typeDeduct') },
        { value: 'package', label: t('admin.transactions.typePackage') },
        { value: 'refund', label: t('admin.transactions.typeRefund') },
      ],
    },
    {
      key: 'status',
      label: t('admin.transactions.txStatus'),
      type: 'select',
      options: [
        { value: 'pending', label: t('admin.transactions.statusPending') },
        { value: 'success', label: t('admin.transactions.statusSuccess') },
        { value: 'failed', label: t('admin.transactions.statusFailed') },
      ],
    },
    { key: 'search', label: t('common.search'), type: 'search', placeholder: t('admin.transactions.txId') },
  ];

  const filtered = useMemo(() => {
    let result = DEMO_TRANSACTIONS;
    if (filters.type) result = result.filter((v) => v.type === filters.type);
    if (filters.status) result = result.filter((v) => v.status === filters.status);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter((v) => v.txId.toLowerCase().includes(q) || v.userName.toLowerCase().includes(q));
    }
    return result;
  }, [filters]);

  const columns = useMemo<DataGridColumn<Transaction>[]>(
    () => [
      { key: 'txId', header: t('admin.transactions.txId'), accessor: (r) => r.txId, className: 'font-mono font-bold text-main' },
      { key: 'user', header: t('admin.transactions.user'), accessor: (r) => r.userName },
      {
        key: 'type',
        header: t('admin.transactions.txType'),
        render: (r) => (
          <span className="text-muted">
            {t(`admin.transactions.type${r.type.charAt(0).toUpperCase() + r.type.slice(1)}` as 'admin.transactions.typeTopup')}
          </span>
        ),
      },
      {
        key: 'amount',
        header: t('admin.transactions.amount'),
        render: (r) => (
          <span className={clsx('font-semibold', r.type === 'deduct' ? 'text-danger' : r.type === 'topup' ? 'text-success' : 'text-brand')}>
            {r.type === 'deduct' ? '-' : '+'}{formatCurrency(r.amount)}
          </span>
        ),
      },
      { key: 'time', header: t('common.createdAt'), accessor: (r) => r.time, sortable: true },
      {
        key: 'status',
        header: t('admin.transactions.txStatus'),
        render: (r) => {
          const tone = r.status === 'success' ? 'success' : r.status === 'failed' ? 'danger' : 'warning';
          const label = t(`admin.transactions.status${r.status.charAt(0).toUpperCase() + r.status.slice(1)}` as 'admin.transactions.statusPending');
          return <StatusBadge tone={tone} size="sm">{label}</StatusBadge>;
        },
      },
    ],
    [t],
  );

  return (
    <div className="flex flex-col gap-5">
      {/* 3 StatCards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon="download"
          label={t('admin.transactions.totalTopup')}
          value={formatCurrency(TX_STATS.totalTopup)}
          tone="success"
        />
        <StatCard
          icon="creditCard"
          label={t('admin.transactions.totalDeduct')}
          value={formatCurrency(TX_STATS.totalDeduct)}
          tone="danger"
        />
        <StatCard
          icon="alert"
          label={t('admin.transactions.pendingTx')}
          value={TX_STATS.pendingTx}
          tone="warning"
        />
      </div>

      <FilterBar
        filters={filterConfigs}
        values={filters}
        onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
      />

      {isLoading ? (
        <div className="p-8 text-center text-muted">Loading transactions...</div>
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

      <Drawer
        open={!!selected}
        title={`${t('admin.transactions.txId')} ${selected?.txId}`}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="flex flex-col gap-4 animate-fade-in-up">
            <div className="rounded-xl border border-subtle bg-surface p-4">
              <p className="text-xs text-muted mb-1">{t('admin.transactions.amount')}</p>
              <p className={clsx('text-2xl font-bold', selected.type === 'deduct' ? 'text-danger' : selected.type === 'topup' ? 'text-success' : 'text-brand')}>
                {selected.type === 'deduct' ? '-' : '+'}{formatCurrency(selected.amount)}
              </p>
            </div>
            
            <div className="flex flex-col gap-2 rounded-xl border border-subtle bg-accent p-3">
              <Row label={t('admin.transactions.user')} value={selected.userName} />
              <Row label={t('admin.transactions.txType')} value={t(`admin.transactions.type${selected.type.charAt(0).toUpperCase() + selected.type.slice(1)}` as 'admin.transactions.typeTopup')} />
              <Row label={t('common.createdAt')} value={selected.time} />
              <Row
                label={t('admin.transactions.txStatus')}
                value={t(`admin.transactions.status${selected.status.charAt(0).toUpperCase() + selected.status.slice(1)}` as 'admin.transactions.statusPending')}
              />
            </div>

            {selected.type === 'topup' && selected.sepayRef && (
              <div className="rounded-xl border border-subtle bg-surface p-4">
                <p className="text-sm font-semibold text-main mb-3">SePay Webhook Detail</p>
                <div className="flex flex-col gap-2">
                  <Row label={t('admin.transactions.sepayRef')} value={selected.sepayRef} mono />
                  <div>
                    <p className="text-xs text-muted mb-1">{t('admin.transactions.sepayPayload')}</p>
                    <pre className="rounded-lg bg-ink/5 p-2 text-[10px] font-mono text-muted overflow-x-auto">
                      {selected.sepayPayload ? JSON.stringify(JSON.parse(selected.sepayPayload), null, 2) : '{}'}
                    </pre>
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

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-muted">{label}</span>
      <span className={clsx('font-semibold text-body', mono && 'font-mono')}>{value}</span>
    </div>
  );
}
