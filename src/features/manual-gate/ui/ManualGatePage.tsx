import { useState } from 'react';
import { clsx } from 'clsx';
import { useTranslation } from '@shared/config/i18n';
import { Icon, Panel, TabBar, ConfirmDialog } from '@shared/ui/layout';
import type { TabBarItem } from '@shared/ui/layout';

// ============================================================
// ManualGatePage — Xử lý yêu cầu thủ công (cổng vào/ra)
//
// 2 tab: "Xác nhận xe" | "In vé giấy"
// TODO: POST /vehicle-checkin/manual-override
// TODO: POST /guest/ticket
// ============================================================
export function ManualGatePage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('confirm');
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Form state — Tab Xác nhận
  const [gate, setGate] = useState('entry');
  const [plate, setPlate] = useState('');
  const [reason, setReason] = useState('');

  // Form state — Tab In vé
  const [guestPhone, setGuestPhone] = useState('');
  const [guestPlate, setGuestPlate] = useState('');
  const [ticketCreated, setTicketCreated] = useState(false);

  const tabs: TabBarItem[] = [
    { id: 'confirm', label: t('guard.manualGate.tabConfirm'), icon: 'scan' },
    { id: 'print', label: t('guard.manualGate.tabPrintTicket'), icon: 'printer' },
  ];

  const handleConfirmBarrier = () => {
    // TODO: gọi API POST /vehicle-checkin/manual-override
    setConfirmOpen(false);
    setPlate('');
    setReason('');
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: gọi API POST /guest/ticket
    setTicketCreated(true);
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex justify-center">
        <div className="inline-flex rounded-xl border border-subtle bg-surface p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setActiveTab(tab.id); setTicketCreated(false); }}
              className={clsx(
                'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold',
                'transition-all duration-200 ease-expo',
                activeTab === tab.id
                  ? 'bg-ink text-on-ink shadow-sm'
                  : 'text-muted hover:text-main hover:bg-accent',
              )}
            >
              <Icon name={tab.icon!} size={16} strokeWidth={1.8} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'confirm' && (
        <Panel className="animate-fade-in-up">
          <form
            onSubmit={(e) => { e.preventDefault(); setConfirmOpen(true); }}
            className="flex flex-col gap-4"
          >
            {/* Chọn cổng */}
            <div>
              <label className="form-label">{t('guard.manualGate.selectGate')}</label>
              <div className="flex gap-2">
                {(['entry', 'exit'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGate(g)}
                    className={clsx(
                      'flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold',
                      'transition-all duration-200 ease-expo',
                      gate === g
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-subtle bg-surface text-muted hover:border-strong',
                    )}
                  >
                    <Icon name={g === 'entry' ? 'scan' : 'car'} size={16} strokeWidth={1.8} className="mx-auto mb-1" />
                    {t(`guard.manualGate.gate${g === 'entry' ? 'Entry' : 'Exit'}`)}
                  </button>
                ))}
              </div>
            </div>

            {/* Biển số */}
            <div>
              <label htmlFor="manual-gate-plate" className="form-label">
                {t('guard.manualGate.plateNumber')}
              </label>
              <input
                id="manual-gate-plate"
                type="text"
                value={plate}
                onChange={(e) => setPlate(e.target.value.toUpperCase())}
                placeholder={t('guard.manualGate.plateHint')}
                className="input-field font-mono uppercase tracking-wider"
                required
              />
            </div>

            {/* Lý do can thiệp */}
            <div>
              <label htmlFor="manual-gate-reason" className="form-label">
                {t('guard.manualGate.reason')} <span className="text-danger">*</span>
              </label>
              <textarea
                id="manual-gate-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t('guard.manualGate.reasonRequired')}
                required
                className="input-field min-h-[80px] resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={!plate.trim() || !reason.trim()}
              className="btn btn-primary"
            >
              <Icon name="alert" size={16} strokeWidth={2} />
              {t('guard.manualGate.confirmBarrier')}
            </button>
          </form>
        </Panel>
      )}

      {activeTab === 'print' && (
        <Panel className="animate-fade-in-up">
          {!ticketCreated ? (
            <form onSubmit={handleCreateTicket} className="flex flex-col gap-4">
              <div>
                <label htmlFor="guest-phone" className="form-label">
                  {t('guard.manualGate.phoneNumber')}
                </label>
                <input
                  id="guest-phone"
                  type="tel"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="0901234567"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label htmlFor="guest-plate" className="form-label">
                  {t('guard.manualGate.plateNumber')}
                </label>
                <input
                  id="guest-plate"
                  type="text"
                  value={guestPlate}
                  onChange={(e) => setGuestPlate(e.target.value.toUpperCase())}
                  className="input-field font-mono uppercase tracking-wider"
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary">
                {t('guard.manualGate.createTicket')}
              </button>
            </form>
          ) : (
            <div className="flex flex-col items-center gap-4 py-4 animate-fade-in-up">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-success/10 text-success">
                <Icon name="check" size={28} strokeWidth={2} />
              </div>
              <h3 className="text-lg font-bold text-main">{t('guard.manualGate.ticketPreview')}</h3>
              {/* Preview vé */}
              <div className="w-full max-w-xs rounded-xl border border-subtle bg-accent p-5 text-center">
                <p className="text-xs text-muted">{t('guard.manualGate.ticketCode')}</p>
                <p className="mt-1 font-mono text-xl font-bold tracking-widest text-main">
                  VL-{Date.now().toString(36).toUpperCase().slice(-6)}
                </p>
                <div className="divider my-3" />
                <p className="font-mono text-sm font-semibold text-body">{guestPlate}</p>
                <p className="text-xs text-muted">{guestPhone}</p>
                <p className="mt-1 text-xs text-muted">
                  {new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })}
                </p>
                {/* QR placeholder */}
                <div className="mx-auto mt-3 grid h-24 w-24 place-items-center rounded-lg border-2 border-dashed border-subtle bg-surface">
                  <Icon name="scan" size={32} className="text-muted/40" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn btn-primary max-w-xs"
              >
                <Icon name="printer" size={16} strokeWidth={2} />
                {t('guard.manualGate.printTicket')}
              </button>
            </div>
          )}
        </Panel>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={t('guard.manualGate.confirmBarrier')}
        message={t('guard.manualGate.confirmBarrierMsg', { plate })}
        tone="warning"
        confirmLabel={t('common.confirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleConfirmBarrier}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
