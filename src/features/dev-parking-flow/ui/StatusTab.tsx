import { useState } from 'react';
import { clsx } from 'clsx';
import { Icon, Panel } from '@shared/ui/layout';
import { Chip } from '@shared/ui/Chip';
import { TextInput } from '@shared/ui/form/fields';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDate, formatDateTime, formatDuration, formatMoney } from '@shared/utils/format.utils';
import type { DevAccountOverview, FlowSession } from '@shared/models/dev-flow.model';
import { PAYMENT_METHOD } from '../libs/flow-labels';

// ============================================================
// Tab Trạng thái: ví (sửa được), gói, uy tín, xe, lịch sử gửi xe của tài khoản test.
// ============================================================
export function StatusTab({
  overview,
  onSetWallet,
  isSavingWallet,
}: {
  overview: DevAccountOverview;
  onSetWallet: (balance: number) => Promise<unknown>;
  isSavingWallet: boolean;
}) {
  const sessions = overview.currentSession
    ? [overview.currentSession, ...overview.sessions.filter((s) => s.id !== overview.currentSession!.id)]
    : overview.sessions;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 md:grid-cols-3">
        <WalletCard balance={overview.wallet.balance} onSave={onSetWallet} isSaving={isSavingWallet} />
        <PackageCard overview={overview} />
        <ReputationCard overview={overview} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Panel title="Xe đã đăng ký" icon="car">
            {overview.vehicles.length === 0 ? (
              <p className="text-sm text-muted">Chưa đăng ký xe - check-in sẽ dừng ở bước khớp xe.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {overview.vehicles.map((vehicle) => (
                  <span
                    key={vehicle.id}
                    className="rounded-lg border border-strong bg-page px-3 py-1.5 font-mono text-sm font-bold tracking-wide text-main"
                  >
                    {vehicle.plate}
                    {vehicle.isDefault && <span className="ml-1.5 text-xs font-semibold text-brand">mặc định</span>}
                  </span>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Gói đã mua" icon="ticket">
            {overview.packages.length === 0 ? (
              <p className="text-sm text-muted">Chưa mua gói nào.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-subtle">
                {overview.packages.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-main">{item.name}</span>
                      <span className="block text-xs text-muted">
                        {formatDate(item.startsAt)} → {formatDate(item.expiresAt)}
                        {item.autoRenew ? ' · tự gia hạn' : ''}
                      </span>
                    </span>
                    <Chip tone={item.active ? 'success' : 'neutral'}>{item.active ? 'Còn hạn' : 'Hết hạn'}</Chip>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel title="Lịch sử gửi xe" icon="clock" className="min-w-0">
          <SessionTable sessions={sessions} />
        </Panel>
      </div>
    </div>
  );
}

/** Số dư: mặc định chỉ xem, bấm bút chì mới cho nhập rồi lưu. */
function WalletCard({
  balance,
  onSave,
  isSaving,
}: {
  balance: string;
  onSave: (balance: number) => Promise<unknown>;
  isSaving: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const startEdit = () => {
    setDraft(String(Math.round(Number(balance))));
    setError(null);
    setEditing(true);
  };

  const save = async () => {
    const value = Number(draft);
    if (!Number.isFinite(value) || value < 0) {
      setError('Số dư phải là số không âm');
      return;
    }
    try {
      await onSave(value);
      setEditing(false);
    } catch (err) {
      setError(resolveApiErrorMessage(err));
    }
  };

  return (
    <Panel
      title="Ví điện tử"
      icon="wallet"
      aside={
        !editing && (
          <button
            type="button"
            onClick={startEdit}
            title="Sửa số dư"
            aria-label="Sửa số dư"
            className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-accent hover:text-brand"
          >
            <Icon name="edit" size={15} />
          </button>
        )
      }
    >
      {editing ? (
        <div className="flex flex-col gap-2">
          <TextInput
            type="number"
            min={0}
            step={1000}
            value={draft}
            autoFocus
            suffix="VND"
            invalid={!!error}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void save();
              if (event.key === 'Escape') setEditing(false);
            }}
          />
          <div className="flex flex-wrap gap-1.5">
            {[0, 3000, 18000, 50000, 200000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDraft(String(preset))}
                className="rounded-lg border border-subtle px-2 py-1 text-xs font-semibold text-muted hover:border-brand hover:text-brand"
              >
                {formatMoney(preset)}
              </button>
            ))}
          </div>
          {error && <p className="text-xs text-danger">{error}</p>}
          <div className="mt-1 flex gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void save()}
              className="flex-1 rounded-xl bg-brand px-3 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-brand-dark disabled:opacity-60"
            >
              {isSaving ? 'Đang lưu…' : 'Lưu'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-xl border border-subtle px-3 py-2 text-sm font-semibold text-muted hover:bg-accent"
            >
              Huỷ
            </button>
          </div>
          <p className="text-[11px] text-muted">Đặt thẳng số dư, không tạo giao dịch (chỉ dùng khi dev).</p>
        </div>
      ) : (
        <>
          <p className="text-[28px] leading-tight font-extrabold tracking-tight tabular-nums text-main">
            {formatMoney(balance)}
          </p>
          <p className="mt-1 text-xs text-muted">Bấm bút chì để đổi số dư, dựng tình huống đủ/thiếu tiền.</p>
        </>
      )}
    </Panel>
  );
}

function PackageCard({ overview }: { overview: DevAccountOverview }) {
  const pack = overview.activePackage;
  return (
    <Panel title="Gói tháng" icon="ticket">
      {pack ? (
        <>
          <p className="truncate text-lg font-bold text-main">{pack.name}</p>
          <p className="mt-1 text-sm text-muted">
            Còn <span className="font-semibold text-main">{pack.daysLeft} ngày</span> · hết hạn {formatDate(pack.expiresAt)}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Chip tone="success" dot>
              Miễn phí lượt
            </Chip>
            <Chip tone={pack.autoRenew ? 'brand' : 'neutral'}>{pack.autoRenew ? 'Tự gia hạn' : 'Không tự gia hạn'}</Chip>
          </div>
        </>
      ) : (
        <>
          <p className="text-lg font-bold text-main">Không có gói</p>
          <p className="mt-1 text-sm text-muted">Ra bãi sẽ trừ phí lượt từ ví.</p>
        </>
      )}
    </Panel>
  );
}

function ReputationCard({ overview }: { overview: DevAccountOverview }) {
  const reputation = overview.reputation;
  const events = reputation.lichSu.items.slice(0, 4);
  return (
    <Panel title="Điểm uy tín" icon="shield">
      <div className="flex items-baseline gap-2">
        <span className="text-[28px] leading-tight font-extrabold tabular-nums text-main">{reputation.diemUyTin}</span>
        <span className="text-sm text-muted">/ 100 · {reputation.nhanTinhTrang}</span>
      </div>
      <ul className="mt-3 flex flex-col gap-1.5">
        {events.length === 0 && <li className="text-xs text-muted">Chưa có biến động điểm.</li>}
        {events.map((event) => (
          <li key={event.id} className="flex items-center gap-2 text-xs">
            <span
              className={clsx(
                'w-10 shrink-0 text-right font-bold tabular-nums',
                event.diemAnhHuong < 0 ? 'text-danger' : 'text-success',
              )}
            >
              {event.diemAnhHuong > 0 ? '+' : ''}
              {event.diemAnhHuong}
            </span>
            <span className="min-w-0 flex-1 truncate text-body" title={event.ghiChu ?? event.nhanSuKien}>
              {event.ghiChu ?? event.nhanSuKien}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function SessionTable({ sessions }: { sessions: FlowSession[] }) {
  if (sessions.length === 0) {
    return <p className="text-sm text-muted">Chưa có lượt gửi xe nào.</p>;
  }
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[620px] text-sm">
        <thead>
          <tr className="border-b border-subtle text-left text-xs text-muted">
            <th className="px-5 py-2 font-semibold">Biển số</th>
            <th className="px-2 py-2 font-semibold">Vào → Ra</th>
            <th className="px-2 py-2 font-semibold">Thời lượng</th>
            <th className="px-2 py-2 text-right font-semibold">Phí</th>
            <th className="px-5 py-2 font-semibold">Thanh toán</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => {
            const method = session.checkoutPaymentMethod ? PAYMENT_METHOD[session.checkoutPaymentMethod] : null;
            const isOpen = session.status === 'CHECKED_IN';
            return (
              <tr key={session.id} className={clsx('border-b border-subtle last:border-0', isOpen && 'bg-brand-soft')}>
                <td className="px-5 py-2.5 font-mono font-bold text-main">{session.entryPlate}</td>
                <td className="px-2 py-2.5 text-xs text-body">
                  {formatDateTime(session.entryTime)}
                  <br />
                  <span className="text-muted">{isOpen ? 'đang gửi' : formatDateTime(session.exitTime)}</span>
                </td>
                <td className="px-2 py-2.5 text-xs text-body">{formatDuration(session.durationMinutes)}</td>
                <td className="px-2 py-2.5 text-right tabular-nums">
                  {isOpen ? (
                    <span className="text-xs text-muted">~{formatMoney(session.estimatedFee ?? 0)}</span>
                  ) : (
                    <>
                      <span className="font-semibold text-main">{formatMoney(session.feeToBePaid)}</span>
                      {!!session.overnightPenalty && (
                        <span className="block text-[11px] text-warning">gồm phạt {formatMoney(session.overnightPenalty)}</span>
                      )}
                    </>
                  )}
                </td>
                <td className="px-5 py-2.5">
                  {isOpen ? (
                    <Chip tone="success" dot>
                      Trong bãi
                    </Chip>
                  ) : method ? (
                    <Chip tone={method.tone}>{method.label}</Chip>
                  ) : (
                    <span className="text-xs text-muted">–</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
