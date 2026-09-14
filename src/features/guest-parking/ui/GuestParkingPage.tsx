import { useState, useMemo } from 'react';
import { useTranslation, formatCurrency } from '@shared/config/i18n';
import { Panel, DataGrid, StatCard, ConfirmDialog, Icon } from '@shared/ui/layout';
import type { DataGridColumn } from '@shared/ui/layout';
import { DEMO_GUESTS, GUEST_STATS } from '../libs/guest-parking.demo';
import type { GuestSession } from '../libs/guest-parking.demo';

// ============================================================
// GuestParkingPage — Quản lý khách vãng lai
// ============================================================
export function GuestParkingPage() {
  const { t } = useTranslation();
  const [checkoutTarget, setCheckoutTarget] = useState<GuestSession | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'qr' | 'cash'>('qr');

  const columns = useMemo<DataGridColumn<GuestSession>[]>(
    () => [
      { key: 'plate', header: t('guard.guest.plate'), accessor: (r) => r.plate, className: 'font-mono font-semibold' },
      { key: 'phone', header: t('guard.guest.phone'), accessor: (r) => r.phone, className: 'font-mono' },
      { key: 'entryTime', header: t('guard.guest.entryTime'), accessor: (r) => r.entryTime.split(' ')[1] ?? r.entryTime },
      {
        key: 'duration',
        header: t('guard.guest.duration'),
        render: (r) => {
          const hrs = Math.floor(r.durationHours);
          const mins = Math.round((r.durationHours - hrs) * 60);
          return `${hrs}h ${mins}m`;
        }
      },
      {
        key: 'tempFee',
        header: t('guard.guest.tempFee'),
        render: (r) => <span className="font-semibold text-brand">{formatCurrency(r.tempFee)}</span>
      },
      {
        key: 'action',
        header: '',
        render: (r) => (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setCheckoutTarget(r); }}
            className="flex items-center gap-1 rounded-lg bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
          >
            {t('guard.guest.checkout')}
          </button>
        )
      }
    ],
    [t],
  );

  const handleConfirmCheckout = () => {
    // TODO: PATCH /guest/sessions/:id/checkout
    setCheckoutTarget(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon="users"
          label={t('guard.guest.guestCount')}
          value={`${GUEST_STATS.currentGuests} / ${GUEST_STATS.quota}`}
          tone="warning"
        />
      </div>

      <Panel>
        <DataGrid
          columns={columns}
          data={DEMO_GUESTS}
          rowKey={(r) => r.id}
        />
      </Panel>

      {checkoutTarget && (
        <ConfirmDialog
          open={!!checkoutTarget}
          title={t('guard.guest.checkoutConfirm')}
          confirmLabel={paymentMethod === 'cash' ? t('guard.guest.cashConfirm') : t('common.confirm')}
          onConfirm={handleConfirmCheckout}
          onCancel={() => setCheckoutTarget(null)}
          tone="brand"
        >
          <div className="flex flex-col gap-4">
            <div className="rounded-xl bg-accent p-4 text-center">
              <p className="text-sm text-muted">{t('guard.guest.totalFee')}</p>
              <p className="text-3xl font-bold text-brand">{formatCurrency(checkoutTarget.tempFee)}</p>
            </div>
            
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('qr')}
                className={clsx(
                  'flex flex-1 flex-col items-center gap-2 rounded-xl border p-3 transition-colors',
                  paymentMethod === 'qr' ? 'border-brand bg-brand-soft text-brand' : 'border-subtle bg-surface text-muted hover:border-strong'
                )}
              >
                <Icon name="scan" size={24} />
                <span className="text-xs font-semibold">{t('guard.guest.payQr')}</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={clsx(
                  'flex flex-1 flex-col items-center gap-2 rounded-xl border p-3 transition-colors',
                  paymentMethod === 'cash' ? 'border-brand bg-brand-soft text-brand' : 'border-subtle bg-surface text-muted hover:border-strong'
                )}
              >
                <Icon name="creditCard" size={24} />
                <span className="text-xs font-semibold">{t('guard.guest.payCash')}</span>
              </button>
            </div>
          </div>
        </ConfirmDialog>
      )}
    </div>
  );
}
