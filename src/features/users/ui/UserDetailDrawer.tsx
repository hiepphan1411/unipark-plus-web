import { useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Drawer } from '@shared/ui/Overlay';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { ROLE_LABELS } from '@shared/models/user.model';
import { USER_STATUS, VEHICLE_TYPE_LABELS } from '@shared/constants/labels.constants';
import type { VehicleType } from '@shared/models/admin.model';
import { formatDate, formatDateTime, formatMoney, formatNumber } from '@shared/utils/format.utils';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { EVENT_TYPE_LABELS } from '@features/reputation/libs/reputation.labels';
import type { ReputationEventType } from '@shared/models/reputation.model';
import { useUserDetail, useUserMutations } from '../libs/use-users';
import { UserFormModal } from './UserFormModal';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="text-[11.5px] font-semibold tracking-wide text-muted uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-1.5 text-sm">
      <span className="w-32 shrink-0 text-muted">{label}</span>
      <span className="min-w-0 flex-1 truncate text-main">{value}</span>
    </div>
  );
}

// ============================================================
// UserDetailDrawer - hồ sơ, ví, phương tiện, thẻ RFID, uy tín gần đây + sửa/khóa tài khoản
// ============================================================
export function UserDetailDrawer({ userId, onClose }: { userId: number | null; onClose: () => void }) {
  const { user, isLoading, errorMessage } = useUserDetail(userId);
  const { setLocked } = useUserMutations();
  const [editing, setEditing] = useState(false);
  const [confirmLock, setConfirmLock] = useState(false);
  const locked = user?.status === 'locked';

  const toggleLock = () =>
    user && setLocked.mutate({ id: user.id, locked: !locked }, { onSuccess: () => setConfirmLock(false) });

  return (
    <>
      <Drawer
        open={userId !== null}
        onClose={onClose}
        title={user ? (user.fullName ?? user.email) : 'Chi tiết tài khoản'}
        subtitle={user?.email}
        width="md"
        footer={
          user && (
            <>
              <Button variant={locked ? 'secondary' : 'danger'} onClick={() => setConfirmLock(true)}>
                {locked ? 'Mở khóa' : 'Khóa tài khoản'}
              </Button>
              <Button onClick={() => setEditing(true)}>Sửa thông tin</Button>
            </>
          )
        }
      >
        {isLoading && <p className="text-sm text-muted">Đang tải…</p>}
        <ErrorBanner message={errorMessage ?? (setLocked.isError ? resolveApiErrorMessage(setLocked.error) : null)} />

        {user && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="brand">{ROLE_LABELS[user.role]}</Chip>
              <Chip tone={USER_STATUS[user.status].tone} dot>
                {USER_STATUS[user.status].label}
              </Chip>
              {user.stats.inLot && <Chip tone="info">Đang gửi xe trong bãi</Chip>}
              {user.belowWarning && <Chip tone="danger">Uy tín dưới ngưỡng cảnh báo</Chip>}
            </div>

            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-subtle bg-subtle sm:grid-cols-4 [&>*]:bg-surface">
              {[
                ['Điểm uy tín', formatNumber(user.reputationPoint)],
                ['Số dư ví', formatMoney(user.walletBalance)],
                ['Lượt gửi xe', formatNumber(user.stats.totalSessions)],
                ['Vi phạm 30 ngày', formatNumber(user.stats.violations30d)],
              ].map(([label, value]) => (
                <div key={label} className="px-3 py-2.5">
                  <p className="text-[11px] text-muted">{label}</p>
                  <p className="mt-0.5 truncate text-base font-bold text-main">{value}</p>
                </div>
              ))}
            </div>

            <Section title="Hồ sơ">
              <div className="flex flex-col divide-y divide-subtle">
                <Row label="Mã SV/GV" value={user.userIdNumber ?? '–'} />
                <Row label="Số điện thoại" value={user.phoneNumber ?? '–'} />
                <Row label="Ngày sinh" value={formatDate(user.dateOfBirth)} />
                <Row label="Xác thực email" value={user.emailVerified ? 'Đã xác thực' : 'Chưa xác thực'} />
                <Row label="Ngày tạo" value={formatDateTime(user.createdAt)} />
              </div>
            </Section>

            <Section title={`Phương tiện (${user.vehicles.length})`}>
              {user.vehicles.length === 0 ? (
                <p className="text-sm text-muted">Chưa khai báo xe.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {user.vehicles.map((v) => (
                    <li key={v.id} className="flex items-center gap-3 rounded-xl border border-subtle px-3 py-2 text-sm">
                      <span className="font-semibold tracking-wide text-main">{v.plate}</span>
                      <span className="min-w-0 flex-1 truncate text-muted">
                        {[v.vehicleType ? VEHICLE_TYPE_LABELS[v.vehicleType as VehicleType] : null, v.brandName].filter(Boolean).join(' · ') || '–'}
                      </span>
                      {v.isDefault && <Chip tone="brand">Mặc định</Chip>}
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title={`Thẻ RFID (${user.rfidCards.length})`}>
              {user.rfidCards.length === 0 ? (
                <p className="text-sm text-muted">Chưa được gán thẻ.</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {user.rfidCards.map((c) => (
                    <li key={c.cardUid}>
                      <Chip tone={c.isActive ? 'success' : 'neutral'}>
                        {c.cardUid} · {c.isActive ? 'đang dùng' : 'đã thu hồi'}
                      </Chip>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Uy tín gần đây">
              {user.recentReputation.length === 0 ? (
                <p className="text-sm text-muted">Chưa có sự kiện.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-subtle">
                  {user.recentReputation.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 py-2 text-sm">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body">
                          {EVENT_TYPE_LABELS[e.eventType as ReputationEventType] ?? e.eventType}
                        </span>
                        <span className="block text-xs text-muted">{formatDateTime(e.occurredAt)}</span>
                      </span>
                      <span className={clsx('font-semibold', e.impactPoints >= 0 ? 'text-success' : 'text-danger')}>
                        {e.impactPoints > 0 ? `+${e.impactPoints}` : e.impactPoints}
                      </span>
                      <span className="w-8 text-right text-xs text-muted">{e.pointsAfter}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        )}
      </Drawer>

      <UserFormModal open={editing} user={user} onClose={() => setEditing(false)} />

      <ConfirmDialog
        open={confirmLock}
        title={locked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
        message={
          locked
            ? 'Người dùng đăng nhập lại được ngay sau khi mở khóa.'
            : 'Người dùng bị đăng xuất khỏi mọi thiết bị và không đăng nhập được cho tới khi mở khóa.'
        }
        confirmLabel={locked ? 'Mở khóa' : 'Khóa'}
        isConfirming={setLocked.isPending}
        onConfirm={toggleLock}
        onCancel={() => setConfirmLock(false)}
      />
    </>
  );
}
