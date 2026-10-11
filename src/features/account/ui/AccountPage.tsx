import { useAccount } from '../libs/use-account';
import { Panel } from '@shared/ui/layout';
import { Avatar } from '@shared/ui/Avatar';
import { Button } from '@shared/ui/Button';
import { LoadingSpinner } from '@shared/ui/LoadingSpinner';
import { ROLE_LABELS } from '@shared/models/user.model';
import { AppearancePicker } from '@features/settings/ui/AppearancePicker';

// ============================================================
// AccountPage - hồ sơ, giao diện (Liquid Glass / Tối + màu nhấn) và đăng xuất.
// Store ghi CSS variable lên <html> nên toàn bộ shell và nội dung đổi ngay, không cần reload.
// ============================================================
export function AccountPage() {
  const { user, isLoading, handleLogout } = useAccount();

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
  const displayName = user?.fullName ?? user?.email ?? 'Người dùng';

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="flex flex-col gap-5">
        <Panel>
          {/* Đầu thẻ hồ sơ như màn Cá nhân bên mobile: avatar lớn, tên, email */}
          <div className="flex flex-col items-center gap-3 px-2 pt-2 pb-5 text-center">
            <Avatar name={displayName} size={84} />
            <div className="min-w-0">
              <p className="truncate text-[22px] leading-tight font-bold tracking-[-.025em] text-main">{displayName}</p>
              <p className="mt-1 truncate text-[14px] text-muted">{user?.email}</p>
            </div>
            {user?.role && (
              <span className="rounded-full bg-brand-soft px-3 py-1 text-[12.5px] font-semibold text-brand">
                {ROLE_LABELS[user.role]}
              </span>
            )}
          </div>
          <dl className="flex flex-col border-t border-subtle">
            <InfoRow label="Họ tên" value={user?.fullName ?? 'Chưa cập nhật'} />
            <InfoRow label="Điện thoại" value={user?.phoneNumber ?? 'Chưa cập nhật'} />
            <InfoRow label="Điểm uy tín" value={String(user?.reputationPoint ?? 0)} />
            <InfoRow label="Ngày tham gia" value={joinDate} />
          </dl>
        </Panel>

        <Panel title="Phiên đăng nhập">
          <p className="mb-4 text-[14px] leading-relaxed text-muted">
            Đăng xuất sẽ xoá access token trên trình duyệt này. Các thiết bị tin cậy khác không bị ảnh hưởng.
          </p>
          <Button variant="danger" fullWidth onClick={handleLogout}>
            Đăng xuất
          </Button>
        </Panel>
      </div>

      <Panel title="Giao diện">
        <AppearancePicker />
      </Panel>
    </div>
  );
}

/** Dòng kiểu Cài đặt iOS: nhãn bên trái, giá trị màu phụ canh phải */
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-4 border-b border-subtle py-3 last:border-0">
      <dt className="shrink-0 text-[15px] text-main">{label}</dt>
      <dd className="min-w-0 flex-1 truncate text-right text-[15px] text-muted">{value}</dd>
    </div>
  );
}
