import { useState } from 'react';
import { clsx } from 'clsx';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { DateRangePicker } from '@shared/ui/DateRangePicker';
import { Drawer } from '@shared/ui/Overlay';
import { Group, InfoRow, Section } from '@shared/ui/Group';
import { Spinner } from '@shared/ui/LoadingSpinner';
import { Pager } from '@shared/ui/Pager';
import { SearchInput, Select } from '@shared/ui/form/fields';
import { useDebouncedValue } from '@shared/hooks/use-debounced-value';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime, formatMoney, formatNumber } from '@shared/utils/format.utils';
import { lastDays, type DateRange } from '@shared/utils/date-range.utils';
import { PAYMENT_METHOD_LABELS, TRANSACTION_STATUS, TRANSACTION_TYPE } from '@shared/constants/labels.constants';
import type { AdminTransaction, PaymentMethod, TransactionStatus, TransactionType } from '@shared/models/admin.model';
import { useTransactionDetail, useTransactionList } from '../libs/use-transactions';

const PAGE_SIZE = 20;
// Nạp tiền và hoàn tiền là tiền vào ví, còn lại là tiền ra khỏi ví
const INCOMING: TransactionType[] = ['TOPUP', 'REFUND'];

function Amount({ tx }: { tx: Pick<AdminTransaction, 'amount' | 'type'> }) {
  const incoming = INCOMING.includes(tx.type);
  return (
    <span className={clsx('font-semibold tabular-nums', incoming ? 'text-success' : 'text-main')}>
      {incoming ? '+' : '−'}
      {formatMoney(Math.abs(Number(tx.amount)))}
    </span>
  );
}

const COLUMNS: Column<AdminTransaction>[] = [
  { key: 'time', header: 'Thời gian', cell: (t) => <span className="whitespace-nowrap text-muted tabular-nums">{formatDateTime(t.createdAt)}</span> },
  {
    key: 'user',
    header: 'Người dùng',
    cell: (t) =>
      t.user ? (
        <span className="min-w-0">
          <span className="block truncate font-medium text-main">{t.user.fullName ?? t.user.email}</span>
          <span className="mt-0.5 block truncate text-[13px] text-muted">{t.user.email}</span>
        </span>
      ) : (
        <span className="text-muted">Khách vãng lai</span>
      ),
  },
  { key: 'type', header: 'Loại', cell: (t) => <Chip tone={TRANSACTION_TYPE[t.type].tone}>{TRANSACTION_TYPE[t.type].label}</Chip> },
  { key: 'amount', header: 'Số tiền', align: 'right', cell: (t) => <Amount tx={t} /> },
  { key: 'method', header: 'Phương thức', cell: (t) => (t.method ? PAYMENT_METHOD_LABELS[t.method] : '–') },
  {
    key: 'status',
    header: 'Trạng thái',
    cell: (t) => (
      <Chip tone={TRANSACTION_STATUS[t.status].tone} dot>
        {TRANSACTION_STATUS[t.status].label}
      </Chip>
    ),
  },
  { key: 'ref', header: 'Mã tham chiếu', cell: (t) => <span className="font-mono text-[13px] text-muted">{t.referenceCode ?? '–'}</span> },
];

// ============================================================
// TransactionsPage - "Quản lý giao dịch" (Admin, chỉ xem)
// ============================================================
export function TransactionsPage() {
  const [range, setRange] = useState<DateRange>(() => lastDays(30));
  const [keyword, setKeyword] = useState('');
  const [type, setType] = useState<TransactionType | ''>('');
  const [status, setStatus] = useState<TransactionStatus | ''>('');
  const [method, setMethod] = useState<PaymentMethod | ''>('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const q = useDebouncedValue(keyword);

  const list = useTransactionList({
    ...range,
    q,
    type: type || undefined,
    status: status || undefined,
    method: method || undefined,
    page,
    limit: PAGE_SIZE,
  });
  const summary = list.data?.summary;
  const reset = <T,>(setter: (v: T) => void) => (v: T) => (setter(v), setPage(1));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <DateRangePicker value={range} onChange={reset(setRange)} maxDays={366} />
        <SearchInput value={keyword} onChange={reset(setKeyword)} placeholder="Mã tham chiếu, email, mã SePay…" className="w-full sm:w-[260px]" />
        <Select value={type} onChange={(e) => reset(setType)(e.target.value as TransactionType | '')} className="w-auto" aria-label="Loại giao dịch">
          <option value="">Mọi loại</option>
          {(Object.keys(TRANSACTION_TYPE) as TransactionType[]).map((t) => (
            <option key={t} value={t}>
              {TRANSACTION_TYPE[t].label}
            </option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => reset(setStatus)(e.target.value as TransactionStatus | '')} className="w-auto" aria-label="Trạng thái">
          <option value="">Mọi trạng thái</option>
          {(Object.keys(TRANSACTION_STATUS) as TransactionStatus[]).map((s) => (
            <option key={s} value={s}>
              {TRANSACTION_STATUS[s].label}
            </option>
          ))}
        </Select>
        <Select value={method} onChange={(e) => reset(setMethod)(e.target.value as PaymentMethod | '')} className="w-auto" aria-label="Phương thức">
          <option value="">Mọi phương thức</option>
          {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
            <option key={m} value={m}>
              {PAYMENT_METHOD_LABELS[m]}
            </option>
          ))}
        </Select>
      </div>

      {/* Thẻ số liệu rời như StatCard bên mobile */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          ['Phí gửi xe', formatMoney(summary?.successAmountByType.PARKING_FEE ?? 0)],
          ['Bán gói', formatMoney(summary?.successAmountByType.PACKAGE_PURCHASE ?? 0)],
          ['Nạp vào ví', formatMoney(summary?.successAmountByType.TOPUP ?? 0)],
          ['Hoàn tiền', formatMoney(summary?.successAmountByType.REFUND ?? 0)],
          ['Giao dịch lỗi / chờ', `${formatNumber(summary?.countByStatus.FAILED ?? 0)} / ${formatNumber(summary?.countByStatus.PENDING ?? 0)}`],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-[22px] bg-surface px-4 py-3.5 shadow-card">
            <p className="truncate text-[13px] font-medium text-muted">{label}</p>
            <p className="mt-1 truncate text-[20px] leading-tight font-bold tracking-[-.025em] text-main tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      <ErrorBanner message={list.isError ? resolveApiErrorMessage(list.error) : null} />
      <DataTable
        columns={COLUMNS}
        rows={list.data?.items ?? []}
        rowKey={(t) => t.id}
        onRowClick={(t) => setSelectedId(t.id)}
        isLoading={list.isLoading}
        isFetching={list.isFetching}
        emptyText="Không có giao dịch trong khoảng thời gian / bộ lọc này."
        minWidth={880}
      />
      <Pager page={page} limit={PAGE_SIZE} total={list.data?.total ?? 0} onChange={setPage} />

      <TransactionDrawer id={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}

function TransactionDrawer({ id, onClose }: { id: number | null; onClose: () => void }) {
  const { data: tx, isLoading, isError, error } = useTransactionDetail(id);
  return (
    <Drawer open={id !== null} onClose={onClose} title={`Giao dịch #${id ?? ''}`} subtitle={tx ? formatDateTime(tx.createdAt) : undefined}>
      {isLoading && (
        <div className="flex justify-center py-12 text-muted">
          <Spinner size={22} />
        </div>
      )}
      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : null} />
      {tx && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-2 rounded-[20px] bg-surface px-5 pt-5 pb-4 text-center">
            <Chip tone={TRANSACTION_TYPE[tx.type].tone}>{TRANSACTION_TYPE[tx.type].label}</Chip>
            <p className="text-[34px] leading-tight font-bold tracking-[-.03em]">
              <Amount tx={tx} />
            </p>
            <Chip tone={TRANSACTION_STATUS[tx.status].tone} dot>
              {TRANSACTION_STATUS[tx.status].label}
            </Chip>
          </div>
          <Section title="Chi tiết">
            <Group>
              <InfoRow label="Người dùng" value={tx.user ? (tx.user.fullName ?? tx.user.email) : 'Khách vãng lai'} />
              {tx.user?.fullName && <InfoRow label="Email" value={tx.user.email} />}
              <InfoRow label="Phương thức" value={tx.method ? PAYMENT_METHOD_LABELS[tx.method] : '–'} />
              <InfoRow label="Mã tham chiếu" value={tx.referenceCode ?? '–'} valueClassName="font-mono text-[14px]" />
              <InfoRow label="Mã giao dịch SePay" value={tx.sepayTransactionId ?? '–'} valueClassName="font-mono text-[14px]" />
              <InfoRow label="Ví" value={tx.walletId === null ? 'Không sử dụng ví' : `#${tx.walletId}`} />
              {tx.walletBalance !== null && <InfoRow label="Số dư hiện tại" value={formatMoney(tx.walletBalance)} valueClassName="tabular-nums" />}
            </Group>
          </Section>
          {tx.sepayRawPayload && (
            <Section title="Dữ liệu gốc từ SePay">
              <pre className="max-h-[320px] overflow-auto rounded-[20px] bg-surface p-4 font-mono text-[12.5px] leading-relaxed text-body">
                {JSON.stringify(tx.sepayRawPayload, null, 2)}
              </pre>
            </Section>
          )}
        </div>
      )}
    </Drawer>
  );
}
