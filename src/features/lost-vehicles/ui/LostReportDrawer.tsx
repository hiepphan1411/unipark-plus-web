import { useState } from 'react';
import { Drawer } from '@shared/ui/Overlay';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import { Group, GroupItem, InfoRow, Section } from '@shared/ui/Group';
import { Button } from '@shared/ui/Button';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { Spinner } from '@shared/ui/LoadingSpinner';
import { PlateTag } from '@shared/ui/PlateTag';
import { Textarea } from '@shared/ui/form/fields';
import { formatDateTime } from '@shared/utils/format.utils';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { useAuthStore } from '@shared/store/auth.store';
import { UserRole } from '@shared/models/user.model';
import {
  OPEN_LOST_STATUSES,
  type LostVehicleEvent,
  type LostVehicleReportDetail,
  type LostVehicleSession,
} from '@shared/models/lost-vehicle.model';
import { SessionPhoto } from '@features/parking-sessions/ui/SessionPhoto';
import {
  useAddLostReportNote,
  useAssignLostReport,
  useLostVehicleDetail,
  useResolveLostReport,
} from '../libs/use-lost-vehicles';
import { LOST_STATUS_TONE } from '../libs/lost-status';

const RESOLUTION_MIN = 10;

export function LostReportDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: report, isLoading, isError, error } = useLostVehicleDetail(id);

  return (
    <Drawer
      open={id !== null}
      onClose={onClose}
      title={report ? `Báo mất xe ${report.code}` : 'Báo mất xe'}
      subtitle={report ? `Báo lúc ${formatDateTime(report.createdAt)}` : undefined}
      width="lg"
    >
      {isLoading && (
        <div className="flex flex-col items-center gap-2 py-12 text-[13px] text-muted">
          <Spinner size={22} />
          Đang tải hồ sơ…
        </div>
      )}
      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : null} />
      {report && <ReportBody report={report} />}
    </Drawer>
  );
}

function ReportBody({ report }: { report: LostVehicleReportDetail }) {
  const isOpen = OPEN_LOST_STATUSES.includes(report.status);
  const evidence = report.evidence;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2 px-1">
        <Chip tone={LOST_STATUS_TONE[report.status]} dot>
          {report.statusLabel}
        </Chip>
        {report.holdActive && <Chip tone="danger">Đang giữ xe ở cổng ra</Chip>}
        <Chip tone="neutral">{report.reportedViaApp ? 'Báo qua app' : 'Lập tại chốt'}</Chip>
      </div>

      {isOpen && <ReportActions report={report} />}

      {!isOpen && report.resolution && (
        <Section title="Kết luận">
          <Group>
            <GroupItem className="text-[15px] leading-relaxed text-main">{report.resolution}</GroupItem>
            <InfoRow label="Lúc kết luận" value={formatDateTime(report.resolvedAt)} valueClassName="tabular-nums" />
          </Group>
        </Section>
      )}

      <Section title="Thông tin báo">
        <Group>
          <InfoRow label="Biển số" value={<PlateTag plate={report.plate} size="sm" />} />
          <InfoRow label="Xe lúc báo" value={report.sessionStateLabel} />
          <InfoRow label="Người báo" value={report.reporterName ?? '–'} />
          <InfoRow label="Số điện thoại" value={report.reporterPhone ?? '–'} valueClassName="tabular-nums" />
          {report.owner && (
            <InfoRow
              label="Chủ xe"
              value={`${report.owner.fullName ?? report.owner.email}${report.owner.phoneNumber ? `, ${report.owner.phoneNumber}` : ''}`}
            />
          )}
          <InfoRow label="Người xử lý" value={report.assignedName ?? 'Chưa có'} />
          <GroupItem className="text-[15px] leading-relaxed text-body">{report.description}</GroupItem>
        </Group>
      </Section>

      {evidence && (
        <Section title={report.sessionState === 'IN_LOT' ? 'Lượt đang gửi' : 'Lượt gửi gần nhất'}>
          <div className="mb-3 grid gap-4 md:grid-cols-2">
            <SessionPhoto sessionId={evidence.id} direction="entry" src={evidence.entryImage} label="Lúc vào" plate={evidence.entryPlate} />
            <SessionPhoto sessionId={evidence.id} direction="exit" src={evidence.exitImage} label="Lúc ra" plate={evidence.exitPlate} />
          </div>
          <SessionRows session={evidence} />
          {evidence.gateOverrides.length > 0 && (
            <Group className="mt-3">
              {evidence.gateOverrides.map((log) => (
                <InfoRow
                  key={log.id}
                  label={`${log.actionLabel}, ${formatDateTime(log.occurredAt)}`}
                  value={[log.operatorName ?? 'Nút ở chốt bảo vệ', log.reasonLabel, log.identityProofLabel].filter(Boolean).join(', ')}
                />
              ))}
            </Group>
          )}
        </Section>
      )}

      {report.recentSessions.length > 0 && (
        <Section title="Các lượt gần đây của xe">
          <Group>
            {report.recentSessions.map((s) => (
              <GroupItem key={s.id} className="flex-col items-start gap-0.5">
                <span className="text-[14.5px] text-main tabular-nums">
                  Vào {formatDateTime(s.entryTime)}
                  {s.exitTime ? `, ra ${formatDateTime(s.exitTime)}` : ', đang trong bãi'}
                </span>
                <span className="text-[13px] text-muted">
                  {[s.entryMethod && `Vào: ${s.entryMethod}`, s.exitMethod && `Ra: ${s.exitMethod}`].filter(Boolean).join(' | ')}
                </span>
              </GroupItem>
            ))}
          </Group>
        </Section>
      )}

      <Section title="Dòng thời gian">
        <Group>
          {report.events.map((event) => (
            <TimelineRow key={event.id} event={event} />
          ))}
        </Group>
      </Section>
    </div>
  );
}

function SessionRows({ session }: { session: LostVehicleSession }) {
  return (
    <Group>
      <InfoRow label="Giờ vào" value={formatDateTime(session.entryTime)} valueClassName="tabular-nums" />
      <InfoRow label="Vào bằng" value={session.entryMethod ?? '–'} />
      <InfoRow label="Giờ ra" value={session.exitTime ? formatDateTime(session.exitTime) : 'Chưa ra'} valueClassName="tabular-nums" />
      <InfoRow label="Ra bằng" value={session.exitMethod ?? '–'} />
      {session.exitPlate && session.exitPlate !== session.entryPlate && (
        <InfoRow label="Biển lúc ra" value={<PlateTag plate={session.exitPlate} size="sm" />} />
      )}
    </Group>
  );
}

function TimelineRow({ event }: { event: LostVehicleEvent }) {
  const alarming = event.action === 'EXIT_BLOCKED';
  return (
    <GroupItem className="flex-col items-start gap-0.5">
      <span className="flex w-full items-baseline justify-between gap-3">
        <span className={alarming ? 'text-[15px] font-semibold text-danger' : 'text-[15px] font-medium text-main'}>
          {event.actionLabel}
        </span>
        <span className="shrink-0 text-[13px] text-muted tabular-nums">{formatDateTime(event.createdAt)}</span>
      </span>
      {(event.actorName || event.note) && (
        <span className="text-[13.5px] leading-snug text-muted">
          {[event.actorName, event.note].filter(Boolean).join(': ')}
        </span>
      )}
    </GroupItem>
  );
}

/** Các bước xử lý: nhận việc, ghi chú xác minh, kết luận. Xác nhận mất xe chỉ admin. */
function ReportActions({ report }: { report: LostVehicleReportDetail }) {
  const isAdmin = useAuthStore((s) => s.user?.role) === UserRole.ADMIN;
  const assign = useAssignLostReport();
  const addNote = useAddLostReportNote();
  const resolve = useResolveLostReport();
  const [note, setNote] = useState('');
  const [resolution, setResolution] = useState('');
  const [confirmLost, setConfirmLost] = useState(false);
  const resolutionOk = resolution.trim().length >= RESOLUTION_MIN;
  const error = assign.errorMessage ?? addNote.errorMessage ?? resolve.errorMessage;

  const submitResolve = (outcome: 'FOUND' | 'CONFIRMED_LOST') =>
    resolve.mutate(
      { id: report.id, outcome, resolution: resolution.trim() },
      { onSuccess: () => (setResolution(''), setConfirmLost(false)) }
    );

  return (
    <Section title="Xử lý">
      <div className="flex flex-col gap-3 rounded-[18px] bg-surface p-4">
        {report.status === 'OPEN' && (
          <Button type="button" id="lost-assign-btn" isLoading={assign.isPending} onClick={() => assign.mutate(report.id)}>
            Nhận xử lý vụ này
          </Button>
        )}

        <div className="flex flex-col gap-2">
          <Textarea
            id="lost-note-input"
            rows={2}
            value={note}
            maxLength={1000}
            placeholder="Ghi chú xác minh: đã xem camera dãy nào, đã gọi ai…"
            onChange={(e) => setNote(e.target.value)}
          />
          <Button
            type="button"
            variant="neutral"
            disabled={note.trim().length < 3}
            isLoading={addNote.isPending}
            onClick={() => addNote.mutate({ id: report.id, note: note.trim() }, { onSuccess: () => setNote('') })}
          >
            Thêm ghi chú
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          <Textarea
            id="lost-resolution-input"
            rows={2}
            value={resolution}
            maxLength={1000}
            placeholder="Kết luận (bắt buộc khi đóng vụ, ít nhất 10 ký tự)"
            onChange={(e) => setResolution(e.target.value)}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              id="lost-found-btn"
              disabled={!resolutionOk}
              isLoading={resolve.isPending && !confirmLost}
              onClick={() => submitResolve('FOUND')}
            >
              Đã tìm thấy xe
            </Button>
            <Button
              type="button"
              variant="danger"
              id="lost-confirm-btn"
              disabled={!resolutionOk || !isAdmin}
              title={isAdmin ? undefined : 'Chỉ quản trị viên được xác nhận mất xe'}
              onClick={() => setConfirmLost(true)}
            >
              Xác nhận mất xe
            </Button>
          </div>
        </div>

        <ErrorBanner message={error} />
      </div>

      <ConfirmDialog
        open={confirmLost}
        title="Xác nhận mất xe"
        message={`Kết luận ${report.code} là mất xe. Chủ xe được báo và bãi xe sẽ làm thủ tục bồi thường, báo công an theo nội quy.`}
        confirmLabel="Xác nhận mất xe"
        tone="danger"
        isConfirming={resolve.isPending}
        onConfirm={() => submitResolve('CONFIRMED_LOST')}
        onCancel={() => setConfirmLost(false)}
      />
    </Section>
  );
}
