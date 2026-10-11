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
import { ErrorBanner, SegmentedControl } from '@shared/ui/Chip';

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
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ledger-event-type" className="px-1 text-[13px] font-medium text-muted">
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
          <p className="mt-3 px-1 text-[13px] text-muted">
            Sổ chỉ ghi thêm: không có thao tác sửa hay xóa. Hoàn điểm do khiếu nại là một dòng mới.
          </p>
        </Panel>

        <ErrorBanner message={errorMessage} />

        <Panel className={clsx('px-0 pt-1 pb-1 transition-opacity', isFetching && 'opacity-70')}>
          <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[14.5px]">
            <thead>
              <tr className="border-b border-subtle text-left text-[13px] text-muted">
                <th className="px-3 pt-3.5 pb-2.5 font-medium first:pl-5">Thời gian</th>
                <th className="px-3 pt-3.5 pb-2.5 font-medium">Người dùng</th>
                <th className="px-3 pt-3.5 pb-2.5 font-medium">Sự kiện</th>
                <th className="px-3 pt-3.5 pb-2.5 text-right font-medium">Điểm</th>
                <th className="px-3 pt-3.5 pb-2.5 pr-5 text-right font-medium">Trước → Sau</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={5} className="px-3 py-12 text-center text-muted">
                    Đang tải…
                  </td>
                </tr>
              )}
              {!isLoading && events.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-12 text-center text-[15px] text-muted">
                    Không có sự kiện phù hợp bộ lọc.
                  </td>
                </tr>
              )}
              {events.map((event) => (
                <tr key={event.id} className="border-b border-subtle transition-colors last:border-0 hover:bg-main/[0.03]">
                  <td className="whitespace-nowrap px-3 py-3 pl-5 text-muted tabular-nums">
                    {formatDateTime(event.thoiGian)}
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setSelectedUserId(event.userId)}
                      className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[13px] font-semibold text-brand tabular-nums transition-colors hover:bg-brand/20"
                    >
                      #{event.userId}
                    </button>
                  </td>
                  <td className="max-w-[260px] px-3 py-3">
                    <span className="block truncate text-body">{event.nhanSuKien}</span>
                    {event.ghiChu && (
                      <span className="mt-0.5 block truncate text-[13px] text-muted">{event.ghiChu}</span>
                    )}
                  </td>
                  <td
                    className={clsx(
                      'px-3 py-3 text-right font-semibold tabular-nums',
                      event.diemAnhHuong >= 0 ? 'text-success' : 'text-danger',
                    )}
                  >
                    {formatPoints(event.diemAnhHuong)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 pr-5 text-right text-muted tabular-nums">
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
          <Panel title="Chi tiết người dùng">
            <p className="text-[14px] leading-relaxed text-muted">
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
