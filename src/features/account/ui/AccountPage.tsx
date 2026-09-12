import { clsx } from 'clsx';
import { useAccount } from '../libs/use-account';
import { Icon, Panel, ShellButton } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import { LoadingSpinner } from '@shared/ui/LoadingSpinner';
import { APP_THEMES } from '@shared/constants/theme.constants';
import { useThemeStore } from '@shared/store/theme.store';
import { ROLE_LABELS } from '@shared/models/user.model';

// ============================================================
// AccountPage - hồ sơ, bảng chọn theme và đăng xuất.
//
// Đây là nơi duy nhất đổi theme: store ghi CSS variable lên :root nên toàn bộ
// shell (command bar, pill, dock) và nội dung đổi màu ngay, không cần reload.
// ============================================================
export function AccountPage() {
  const { user, isLoading, handleLogout } = useAccount();
  const themeId = useThemeStore((s) => s.themeId);
  const setTheme = useThemeStore((s) => s.setTheme);

  if (isLoading && !user) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" label="Đang tải thông tin..." />
      </div>
    );
  }

  const joinDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '--';

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="flex flex-col gap-5">
        <Panel title="Thông tin tài khoản" icon="user">
          <dl className="flex flex-col">
            <InfoRow icon="user" label="Họ tên" value={user?.fullName ?? 'Chưa cập nhật'} />
            <InfoRow icon="cmd" label="Email" value={user?.email ?? '--'} />
            <InfoRow icon="bell" label="Điện thoại" value={user?.phoneNumber ?? 'Chưa cập nhật'} />
            <InfoRow
              icon="shield"
              label="Vai trò"
              value={user?.role ? ROLE_LABELS[user.role] : 'Không xác định'}
            />
            <InfoRow icon="zap" label="Điểm uy tín" value={String(user?.reputationPoint ?? 0)} />
            <InfoRow icon="clock" label="Ngày tham gia" value={joinDate} />
          </dl>
        </Panel>

        <Panel title="Phiên đăng nhập" icon="logout">
          <p className="mb-4 text-sm leading-relaxed text-muted">
            Đăng xuất sẽ xoá access token trên trình duyệt này. Các thiết bị tin cậy khác không bị
            ảnh hưởng.
          </p>
          <ShellButton icon="logout" onClick={handleLogout}>
            Đăng xuất
          </ShellButton>
        </Panel>
      </div>

      <Panel
        title="Giao diện"
        icon="palette"
        aside={<span className="text-xs font-semibold text-muted">{APP_THEMES.length} bảng màu</span>}
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {APP_THEMES.map((theme) => {
            const active = theme.id === themeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => setTheme(theme.id)}
                aria-pressed={active}
                className={clsx(
                  'flex items-center gap-3 rounded-xl border p-3 text-left',
                  'transition-all duration-200 ease-expo hover:-translate-y-px hover:shadow-lift',
                  active ? 'border-brand bg-brand-soft' : 'border-subtle bg-accent'
                )}
              >
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-subtle"
                  style={{ background: theme.bg }}
                >
                  <span
                    className="h-4 w-4 rounded-full"
                    style={{ background: theme.primary }}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-main">
                    {theme.name}
                  </span>
                  <span className="block truncate text-xs text-muted">{theme.desc}</span>
                </span>
                {active && (
                  <Icon name="check" size={16} strokeWidth={2.4} className="shrink-0 text-brand" />
                )}
              </button>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

// ============================================================
// Sub-components
// ============================================================
function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-subtle py-2.5 last:border-0">
      <Icon name={icon} size={16} strokeWidth={1.8} className="shrink-0 text-brand" />
      <dt className="w-28 shrink-0 text-xs text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 truncate text-sm font-medium text-body">{value}</dd>
    </div>
  );
}
