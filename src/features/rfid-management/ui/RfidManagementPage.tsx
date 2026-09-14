import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { useTranslation, formatDate } from '@shared/config/i18n';
import { Panel, DataGrid, StatusBadge, Icon } from '@shared/ui/layout';
import type { DataGridColumn } from '@shared/ui/layout';
import { useQuery } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import type { RfidCard } from '../libs/rfid-management.demo';

// ============================================================
// RfidManagementPage — Quản lý thẻ RFID
// ============================================================
export function RfidManagementPage() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<RfidCard | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const { data: cardsData, isLoading } = useQuery({
    queryKey: ['rfid-cards'],
    queryFn: () => http.get<any[]>('/vehicle-checkin/rfid-cards'),
  });

  const cards: RfidCard[] = useMemo(() => {
    return (cardsData || []).map((c: any) => ({
      id: c.id,
      rfidUid: c.rfidUid,
      ownerType: c.ownerType,
      ownerName: c.ownerName,
      status: c.status,
      issuedAt: c.issuedAt,
      lastUsed: c.lastUsed,
    }));
  }, [cardsData]);

  const filtered = useMemo(() => {
    return cards.filter((r) => {
      if (filters.status && r.status !== filters.status) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        return r.rfidUid.toLowerCase().includes(q) || (r.ownerName && r.ownerName.toLowerCase().includes(q));
      }
      return true;
    });
  }, [cards, filters]);

  const columns = useMemo<DataGridColumn<RfidCard>[]>(
    () => [
      { key: 'rfidUid', header: 'Card UID', accessor: (r) => r.rfidUid, className: 'font-semibold text-main font-mono' },
      { key: 'ownerName', header: t('admin.rfid.owner'), accessor: (r) => r.ownerName || '—' },
      { key: 'ownerType', header: t('admin.rfid.ownerType'), accessor: (r) => r.ownerType || '—' },
      {
        key: 'status',
        header: t('common.status'),
        render: (r) => {
          const tone = r.status === 'active' ? 'success' : r.status === 'blocked' ? 'danger' : 'warning';
          const label = t(`admin.rfid.status${r.status.charAt(0).toUpperCase() + r.status.slice(1)}` as any) || r.status;
          return <StatusBadge tone={tone} size="sm">{label}</StatusBadge>;
        },
      },
      { key: 'issuedAt', header: t('common.createdAt'), accessor: (r) => r.issuedAt ? formatDate(r.issuedAt) : '—', sortable: true },
    ],
    [t],
  );

  return (
    <div className="flex flex-col gap-5 lg:flex-row">
      {/* Cột trái: Danh sách thẻ */}
      <div className="flex-1 min-w-0">
        <Panel title={t('admin.rfid.cardList') || 'Danh sách thẻ RFID'} icon="tag">
          {isLoading ? (
            <div className="p-8 text-center text-muted">Loading RFID cards...</div>
          ) : (
            <DataGrid
              columns={columns}
              data={filtered}
              rowKey={(r) => r.id}
              onRowClick={(r) => setSelected(r)}
              rowClassName={(r) => selected?.id === r.id ? 'bg-brand/10 cursor-pointer' : 'cursor-pointer hover:bg-accent/50'}
            />
          )}
        </Panel>
      </div>

      {/* Cột phải: Chi tiết thẻ */}
      <div className="w-full shrink-0 lg:w-[360px]">
        <Panel title={t('admin.rfid.assignPanel')} icon="tag" className="sticky top-6">
          {selected ? (
            <div className="flex flex-col gap-5 animate-fade-in-up">
              <div className="rounded-xl border border-subtle bg-accent p-4">
                <p className="text-xs text-muted mb-1">{t('admin.rfid.owner')}</p>
                <p className="text-sm font-bold text-main">{selected.ownerName || '—'}</p>
                <p className="text-xs text-muted">Loại: {selected.ownerType || '—'}</p>
              </div>

              <div className="flex flex-col gap-3">
                <label className="text-sm font-semibold text-main">
                  UID: {selected.rfidUid}
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setSelected(null); }}
                  className="btn btn-secondary flex-1"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary flex-1"
                  onClick={() => {
                    setSelected(null);
                  }}
                >
                  <Icon name="check" size={16} strokeWidth={2} />
                  {t('common.confirm')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-10 text-center animate-fade-in-up">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-accent text-muted">
                <Icon name="tag" size={32} strokeWidth={1.5} />
              </span>
              <p className="text-sm text-muted max-w-[200px]">
                Chọn một yêu cầu đang chờ bên trái để gán thẻ RFID.
              </p>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
