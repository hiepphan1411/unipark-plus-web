import { useState } from 'react';
import { Panel } from '@shared/ui/layout';
import { ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { LoadingSpinner } from '@shared/ui/LoadingSpinner';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { AccountSearchItem } from '@shared/models/admin.model';
import { useDevAccount } from '../libs/use-dev-account';
import { AccountPicker } from './AccountPicker';
import { CheckinTab } from './CheckinTab';
import { CheckoutTab } from './CheckoutTab';
import { StatusTab } from './StatusTab';

type Tab = 'status' | 'checkin' | 'checkout';

// ============================================================
// Test luồng gửi xe (chỉ ADMIN, BE chặn ở production): chọn 1 tài khoản rồi chạy thử đúng luồng
// vào/ra bãi của hệ thống - AI nhận diện, tính phí, gói, ví, phạt qua đêm, uy tín, thông báo.
// ============================================================
export function DevParkingFlowPage() {
  const [account, setAccount] = useState<AccountSearchItem | null>(null);
  const [tab, setTab] = useState<Tab>('status');
  const { overview, setWallet, refresh } = useDevAccount(account?.id ?? null);

  const data = overview.data;
  const hasSession = !!data?.currentSession;

  const selectAccount = (next: AccountSearchItem) => {
    setAccount(next);
    setTab('status');
  };

  return (
    <div className="flex flex-col gap-5">
      <AccountPicker
        selected={account}
        overview={data}
        onSelect={selectAccount}
        onClear={() => setAccount(null)}
      />

      {account && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl
              value={tab}
              onChange={setTab}
              options={[
                { value: 'status', label: 'Trạng thái' },
                { value: 'checkin', label: hasSession ? 'Check-in · đang có xe' : 'Check-in' },
                { value: 'checkout', label: hasSession ? 'Check-out' : 'Check-out · chưa có xe' },
              ]}
            />
            <p className="text-xs text-muted">
              Chạy trên dữ liệu THẬT của tài khoản: trừ ví, ghi nợ, trừ điểm và gửi thông báo như cổng thật.
            </p>
          </div>

          <ErrorBanner message={overview.error ? resolveApiErrorMessage(overview.error) : null} />

          {!data ? (
            <Panel>
              <div className="grid place-items-center py-12">
                <LoadingSpinner />
              </div>
            </Panel>
          ) : tab === 'status' ? (
            <StatusTab
              overview={data}
              onSetWallet={(balance) => setWallet.mutateAsync(balance)}
              isSavingWallet={setWallet.isPending}
            />
          ) : tab === 'checkin' ? (
            <CheckinTab key={`in-${account.id}`} overview={data} onDone={() => void refresh()} />
          ) : (
            // key chỉ theo tài khoản: chạy xong tải lại dữ liệu (phiên về null) không được làm
            // mất popup kết quả đang mở
            <CheckoutTab
              key={`out-${account.id}`}
              overview={data}
              onDone={() => void refresh()}
            />
          )}
        </>
      )}
    </div>
  );
}
