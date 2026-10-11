import { useState } from 'react';
import { clsx } from 'clsx';
import { Drawer } from '@shared/ui/Overlay';
import { Group, GroupItem, InfoRow, Section, StatTile } from '@shared/ui/Group';
import { PlateTag } from '@shared/ui/PlateTag';
import { Spinner } from '@shared/ui/LoadingSpinner';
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

/** Dòng trống trong nhóm - chữ phụ canh trái */
function EmptyRow({ text }: { text: string }) {
  return <GroupItem className="text-[15px] text-muted">{text}</GroupItem>;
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
        {isLoading && (
          <div className="flex justify-center py-12 text-muted">
            <Spinner size={22} />
          </div>
        )}
        <ErrorBanner message={errorMessage ?? (setLocked.isError ? resolveApiErrorMessage(setLocked.error) : null)} />

        {user && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2 px-1">
              <Chip tone="brand">{ROLE_LABELS[user.role]}</Chip>
              <Chip tone={USER_STATUS[user.status].tone} dot>
                {USER_STATUS[user.status].label}
              </Chip>
              {user.stats.inLot && <Chip tone="info">Đang gửi xe trong bãi</Chip>}
              {user.belowWarning && <Chip tone="danger">Uy tín dưới ngưỡng cảnh báo</Chip>}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <StatTile
                label="Điểm uy tín"
                value={formatNumber(user.reputationPoint)}
                tone={user.belowWarning ? 'danger' : undefined}
              />
              <StatTile label="Số dư ví" value={formatMoney(user.walletBalance)} />
              <StatTile label="Lượt gửi xe" value={formatNumber(user.stats.totalSessions)} />
              <StatTile
                label="Vi phạm 30 ngày"
                value={formatNumber(user.stats.violations30d)}
                tone={user.stats.violations30d > 0 ? 'danger' : undefined}
              />
            </div>

            <Section title="Hồ sơ">
              <Group>
                <InfoRow label="Mã SV/GV" value={user.userIdNumber ?? '–'} />
                <InfoRow label="Số điện thoại" value={user.phoneNumber ?? '–'} />
                <InfoRow label="Ngày sinh" value={formatDate(user.dateOfBirth)} />
                <InfoRow
                  label="Xác thực email"
                  value={user.emailVerified ? 'Đã xác thực' : 'Chưa xác thực'}
                  valueClassName={user.emailVerified ? undefined : 'text-warning'}
                />
                <InfoRow label="Ngày tạo" value={formatDateTime(user.createdAt)} />
              </Group>
            </Section>

            <Section title={`Phương tiện (${user.vehicles.length})`}>
              <Group>
                {user.vehicles.length === 0 ? (
                  <EmptyRow text="Chưa khai báo xe." />
                ) : (
                  user.vehicles.map((v) => (
                    <GroupItem key={v.id}>
                      <PlateTag plate={v.plate} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-[15px] text-muted">
                        {[v.vehicleType ? VEHICLE_TYPE_LABELS[v.vehicleType as VehicleType] : null, v.brandName]
                          .filter(Boolean)
                          .join(', ') || '–'}
                      </span>
                      {v.isDefault && <Chip tone="brand">Mặc định</Chip>}
                    </GroupItem>
                  ))
                )}
              </Group>
            </Section>

            <Section title={`Thẻ RFID (${user.rfidCards.length})`}>
              <Group>
                {user.rfidCards.length === 0 ? (
                  <EmptyRow text="Chưa được gán thẻ." />
                ) : (
                  user.rfidCards.map((c) => (
                    <GroupItem key={c.cardUid}>
                      <span className="min-w-0 flex-1 truncate font-mono text-[14px] text-main">{c.cardUid}</span>
                      <Chip tone={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Đang dùng' : 'Đã thu hồi'}</Chip>
                    </GroupItem>
                  ))
                )}
              </Group>
            </Section>

            <Section title="Uy tín gần đây">
              <Group>
                {user.recentReputation.length === 0 ? (
                  <EmptyRow text="Chưa có sự kiện." />
                ) : (
                  user.recentReputation.map((e) => (
                    <GroupItem key={e.id}>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] text-main">
                          {EVENT_TYPE_LABELS[e.eventType as ReputationEventType] ?? e.eventType}
                        </span>
                        <span className="mt-0.5 block text-[13px] text-muted">{formatDateTime(e.occurredAt)}</span>
                      </span>
                      <span
                        className={clsx(
                          'text-[15px] font-semibold tabular-nums',
                          e.impactPoints >= 0 ? 'text-success' : 'text-danger',
                        )}
                      >
                        {e.impactPoints > 0 ? `+${e.impactPoints}` : e.impactPoints}
                      </span>
                      <span className="w-9 text-right text-[13px] text-muted tabular-nums" title="Điểm sau sự kiện">
                        {e.pointsAfter}
                      </span>
                    </GroupItem>
                  ))
                )}
              </Group>
            </Section>
          </div>
        )}
      </Drawer>

      <UserFormModal open={editing} user={user} onClose={() => setEditing(false)} />

      <ConfirmDialog
        open={confirmLock}
        title={locked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
        tone={locked ? 'default' : 'danger'}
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
