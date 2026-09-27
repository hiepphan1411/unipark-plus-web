import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { Icon, Panel, ShellButton } from '@shared/ui/layout';
import { SearchInput } from '@shared/ui/form/fields';
import { Chip } from '@shared/ui/Chip';
import { adminService } from '@shared/services/admin.service';
import { useDebouncedValue } from '@shared/hooks/use-debounced-value';
import { ROLE_LABELS } from '@shared/models/user.model';
import type { AccountSearchItem } from '@shared/models/admin.model';
import type { DevAccountOverview } from '@shared/models/dev-flow.model';
import { formatMoney, initials } from '@shared/utils/format.utils';

const MIN_QUERY = 2;

// ============================================================
// Bước đầu của trang: tìm tài khoản test theo họ tên/email/SĐT/MSSV. Đã chọn thì thu gọn thành
// thẻ tóm tắt (số dư, uy tín, đang gửi xe hay không) + nút đổi tài khoản.
// ============================================================
export function AccountPicker({
  selected,
  overview,
  onSelect,
  onClear,
}: {
  selected: AccountSearchItem | null;
  overview: DevAccountOverview | undefined;
  onSelect: (account: AccountSearchItem) => void;
  onClear: () => void;
}) {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim());

  const results = useQuery({
    queryKey: ['dev-flow', 'search', debounced],
    queryFn: () => adminService.searchAccounts(debounced),
    enabled: debounced.length >= MIN_QUERY && !selected,
  });

  if (selected) {
    const name = selected.fullName ?? selected.email;
    const session = overview?.currentSession;
    return (
      <Panel>
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink text-base font-bold text-on-ink">
            {initials(name)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-base font-bold text-main">{name}</span>
              <Chip tone="brand">{ROLE_LABELS[selected.role]}</Chip>
              {session ? (
                <Chip tone="success" dot>
                  Đang gửi {session.entryPlate}
                </Chip>
              ) : (
                <Chip tone="neutral">Không có xe trong bãi</Chip>
              )}
            </div>
            <p className="truncate text-sm text-muted">{selected.email}</p>
          </div>
          <dl className="flex gap-6">
            <div>
              <dt className="text-xs text-muted">Số dư ví</dt>
              <dd className="text-lg font-bold tabular-nums text-main">
                {overview ? formatMoney(overview.wallet.balance) : '…'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Uy tín</dt>
              <dd className="text-lg font-bold tabular-nums text-main">
                {overview ? overview.user.reputationPoint : '…'}
              </dd>
            </div>
          </dl>
          <ShellButton icon="refresh" onClick={onClear}>
            Đổi tài khoản
          </ShellButton>
        </div>
      </Panel>
    );
  }

  const items = results.data ?? [];
  return (
    <Panel title="Chọn tài khoản test" icon="users">
      <SearchInput value={query} onChange={setQuery} placeholder="Tìm theo họ tên, email, SĐT hoặc MSSV…" />
      <div className="mt-3 flex flex-col gap-1.5">
        {debounced.length < MIN_QUERY && (
          <p className="py-6 text-center text-sm text-muted">Gõ ít nhất {MIN_QUERY} ký tự để tìm tài khoản.</p>
        )}
        {debounced.length >= MIN_QUERY && results.isFetching && (
          <p className="py-6 text-center text-sm text-muted">Đang tìm…</p>
        )}
        {debounced.length >= MIN_QUERY && !results.isFetching && items.length === 0 && (
          <p className="py-6 text-center text-sm text-muted">Không có tài khoản nào khớp "{debounced}".</p>
        )}
        {items.map((account, index) => {
          const name = account.fullName ?? account.email;
          return (
            <button
              key={account.id}
              type="button"
              onClick={() => onSelect(account)}
              style={{ animationDelay: `${index * 30}ms` }}
              className={clsx(
                'flex animate-row-in items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left',
                'transition-colors duration-200 ease-expo hover:border-subtle hover:bg-accent',
              )}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-sm font-bold text-brand">
                {initials(name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-main">{name}</span>
                <span className="block truncate text-xs text-muted">
                  {account.email}
                  {account.userIdNumber ? ` · ${account.userIdNumber}` : ''}
                </span>
              </span>
              <Chip>{ROLE_LABELS[account.role]}</Chip>
              <Icon name="chevronRight" size={16} className="text-muted" />
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
