import { useState } from 'react';
import { clsx } from 'clsx';
import { Panel } from '@shared/ui/layout';
import { Input } from '@shared/ui/Input';
import { Select } from '@shared/ui/form/fields';
import type { ReputationEventType } from '@shared/models/reputation.model';
import { useReputationLedger } from '../libs/use-reputation-ledger';

import {
  EVENT_TYPES,
  EVENT_TYPE_LABELS,
  formatDateTime,
  formatPoints,
} from '../libs/reputation.labels';
import { Pager } from '@shared/ui/Pager';
import { UserScorePanel } from './UserScorePanel';
import { UserScoresView } from './UserScoresView';
import { SegmentedControl } from '@shared/ui/Chip';

const PAGE_SIZE = 20;

// input type=date trả 'YYYY-MM-DD' - gửi kèm múi giờ VN để lọc đúng theo ngày người xem
function toStartOfDay(date: string): string | undefined {
  return date ? `${date}T00:00:00+07:00` : undefined;
}
function toEndOfDay(date: string): string | undefined {
  return date ? `${date}T23:59:59+07:00` : undefined;
}

// Tab "Sổ sự kiện" - toàn bộ sự kiện cộng/trừ điểm, lọc theo người/loại/ngày
function EventsView() {
  const [userIdInput, setUserIdInput] = useState('');
  const [eventType, setEventType] = useState<ReputationEventType | ''>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  const userId = Number(userIdInput) > 0 ? Number(userIdInput) : undefined;
  const { events, total, isLoading, isFetching, errorMessage } = useReputationLedger({
    userId,
    loaiSuKien: eventType || undefined,
    tuNgay: toStartOfDay(fromDate),
    denNgay: toEndOfDay(toDate),
    page,
    limit: PAGE_SIZE,
  });

  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <Panel>
          <div className="grid gap-3 md:grid-cols-4">
            <Input
              id="ledger-user-id"
              label="Mã người dùng"
              inputMode="numeric"
              placeholder="Vd: 12"
              value={userIdInput}
              onChange={(e) => resetPage(setUserIdInput)(e.target.value.replace(/\D/g, ''))}
            />
            <div>
              <label htmlFor="ledger-event-type" className="form-label">
                Loại sự kiện
              </label>
              <Select
                id="ledger-event-type"
                value={eventType}
                onChange={(e) => resetPage(setEventType)(e.target.value as ReputationEventType | '')}
              >
                <option value="">Tất cả</option>
                {EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {EVENT_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
            </div>
            <Input
              id="ledger-from"
              label="Từ ngày"
              type="date"
              value={fromDate}
              onChange={(e) => resetPage(setFromDate)(e.target.value)}
            />
            <Input
              id="ledger-to"
              label="Đến ngày"
              type="date"
              value={toDate}
              onChange={(e) => resetPage(setToDate)(e.target.value)}
            />
          </div>
          <p className="mt-3 text-xs text-muted">
            Sổ chỉ ghi thêm: không có thao tác sửa hay xóa. Hoàn điểm do khiếu nại là một dòng mới.
          </p>
        </Panel>

        {errorMessage && (
          <div className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger" role="alert">
            {errorMessage}
          </div>
        )}

        <Panel className={clsx('transition-opacity', isFetching && 'opacity-70')}>
          <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-subtle text-left text-xs text-muted">
                <th className="px-3 py-2.5 font-semibold">Thời gian</th>
                <th className="px-3 py-2.5 font-semibold">Người dùng</th>
                <th className="px-3 py-2.5 font-semibold">Sự kiện</th>
                <th className="px-3 py-2.5 text-right font-semibold">Điểm</th>
                <th className="px-3 py-2.5 text-right font-semibold">Trước → Sau</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-muted">
                    Đang tải…
                  </td>
                </tr>
              )}
              {!isLoading && events.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-muted">
                    Không có sự kiện phù hợp bộ lọc.
                  </td>
                </tr>
              )}
              {events.map((event) => (
                <tr key={event.id} className="border-b border-subtle last:border-0 hover:bg-accent">
                  <td className="whitespace-nowrap px-3 py-2.5 text-muted">
                    {formatDateTime(event.thoiGian)}
                  </td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedUserId(event.userId)}
                      className="font-semibold text-brand hover:underline"
                    >
                      #{event.userId}
                    </button>
                  </td>
                  <td className="max-w-[260px] px-3 py-2.5">
                    <span className="block truncate text-body">{event.nhanSuKien}</span>
                    {event.ghiChu && (
                      <span className="block truncate text-xs text-muted">{event.ghiChu}</span>
                    )}
                  </td>
                  <td
                    className={clsx(
                      'px-3 py-2.5 text-right font-semibold',
                      event.diemAnhHuong >= 0 ? 'text-success' : 'text-danger',
                    )}
                  >
                    {formatPoints(event.diemAnhHuong)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right text-muted">
                    {event.diemTruocKhi} → {event.diemSauKhi}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </Panel>

        <Pager page={page} limit={PAGE_SIZE} total={total} onChange={setPage} />
      </div>

      <div className="min-w-0">
        {selectedUserId !== null ? (
          <UserScorePanel
            key={selectedUserId}
            userId={selectedUserId}
            onClose={() => setSelectedUserId(null)}
          />
        ) : (
          <Panel title="Chi tiết người dùng" icon="user">
            <p className="text-sm text-muted">
              Bấm vào mã người dùng trong bảng để xem điểm hiện tại, số vi phạm 30 ngày và lịch sử chi tiết.
            </p>
          </Panel>
        )}
      </div>
    </div>
  );
}

type LedgerTab = 'events' | 'users';

// ============================================================
// ReputationLedgerPage - "Sổ uy tín" (Admin, chỉ đọc): sổ sự kiện + điểm từng người dùng
// ============================================================
export function ReputationLedgerPage() {
  const [tab, setTab] = useState<LedgerTab>('users');
  return (
    <div className="flex flex-col gap-5">
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'users', label: 'Điểm người dùng' },
          { value: 'events', label: 'Sổ sự kiện' },
        ]}
      />
      {tab === 'users' ? <UserScoresView /> : <EventsView />}
    </div>
  );
}
