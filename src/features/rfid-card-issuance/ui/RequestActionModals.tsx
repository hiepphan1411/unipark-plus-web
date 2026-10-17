import { useEffect, useState } from 'react';
import { Button } from '@shared/ui/Button';
import { ErrorBanner } from '@shared/ui/Chip';
import { Group, InfoRow } from '@shared/ui/Group';
import { Modal } from '@shared/ui/Overlay';
import { Field, TextInput, Textarea } from '@shared/ui/form/fields';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime } from '@shared/utils/format.utils';
import type { AdminRfidCardRequest } from '@shared/models/admin.model';
import { useRfidRequestMutations } from '../libs/use-rfid-issuance';
import { REQUEST_TYPE_LABEL } from '../libs/rfid-issuance.labels';

function requesterName(request: AdminRfidCardRequest): string {
  return request.user ? (request.user.fullName ?? request.user.email) : 'Tài khoản đã xoá';
}

/** Thông tin người nhận - bảo vệ đối chiếu với thẻ SV/CCCD trước khi giao thẻ */
function RequesterSummary({ request }: { request: AdminRfidCardRequest }) {
  return (
    <Group className="bg-accent/60">
      <InfoRow label="Người đăng ký" value={requesterName(request)} />
      <InfoRow label="MSSV / Mã GV" value={request.user?.userIdNumber ?? '–'} />
      <InfoRow label="Email" value={request.user?.email ?? '–'} />
      <InfoRow label="Loại" value={REQUEST_TYPE_LABEL[request.type]} />
      {request.replacedCardUid && (
        <InfoRow label="Thẻ đã mất" value={<span className="font-mono">{request.replacedCardUid}</span>} />
      )}
      <InfoRow label="Đăng ký lúc" value={formatDateTime(request.createdAt)} />
      {request.note && <InfoRow label="Ghi chú" value={request.note} valueClassName="whitespace-normal" />}
    </Group>
  );
}

// ============================================================
// IssueCardModal - nhập/quẹt UID thẻ vừa in để cấp cho người đăng ký. Đầu đọc USB gõ UID rồi
// Enter như bàn phím, nên ô nhập tự focus và Enter là gửi luôn.
// ============================================================
export function IssueCardModal({ request, onClose }: { request: AdminRfidCardRequest | null; onClose: () => void }) {
  const { issue } = useRfidRequestMutations();
  const [cardUid, setCardUid] = useState('');

  useEffect(() => {
    if (!request) return;
    setCardUid('');
    issue.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  const uid = cardUid.replace(/\s+/g, '').toUpperCase();
  const submit = () => {
    if (!request || !uid) return;
    issue.mutate({ id: request.id, cardUid: uid }, { onSuccess: onClose });
  };

  return (
    <Modal
      open={request !== null}
      onClose={onClose}
      title="Cấp thẻ RFID"
      subtitle={request ? requesterName(request) : undefined}
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={issue.isPending}>
            Huỷ
          </Button>
          <Button onClick={submit} isLoading={issue.isPending} disabled={!uid}>
            Cấp thẻ
          </Button>
        </>
      }
    >
      {request && (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <ErrorBanner message={issue.isError ? resolveApiErrorMessage(issue.error) : null} />
          <RequesterSummary request={request} />
          <Field
            label="UID thẻ"
            required
            htmlFor="issue-uid"
            hint="Quẹt thẻ vào đầu đọc USB hoặc gõ UID in trên thẻ. Thẻ cũ còn hiệu lực của tài khoản sẽ bị vô hiệu."
          >
            <TextInput
              id="issue-uid"
              autoFocus
              autoComplete="off"
              value={cardUid}
              maxLength={64}
              onChange={(e) => setCardUid(e.target.value)}
              placeholder="A1B2C3D4"
              className="font-mono tracking-wider uppercase"
            />
          </Field>
        </form>
      )}
    </Modal>
  );
}

// ============================================================
// RejectRequestModal - từ chối kèm lý do (gửi thông báo cho người đăng ký)
// ============================================================
export function RejectRequestModal({ request, onClose }: { request: AdminRfidCardRequest | null; onClose: () => void }) {
  const { reject } = useRfidRequestMutations();
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!request) return;
    setReason('');
    reject.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  return (
    <Modal
      open={request !== null}
      onClose={onClose}
      title="Từ chối yêu cầu"
      subtitle={request ? requesterName(request) : undefined}
      width="sm"
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={reject.isPending}>
            Huỷ
          </Button>
          <Button
            variant="destructive"
            isLoading={reject.isPending}
            disabled={!reason.trim()}
            onClick={() => request && reject.mutate({ id: request.id, reason: reason.trim() }, { onSuccess: onClose })}
          >
            Từ chối
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBanner message={reject.isError ? resolveApiErrorMessage(reject.error) : null} />
        <Field label="Lý do" required htmlFor="reject-reason" hint="Người đăng ký nhận được lý do này qua thông báo.">
          <Textarea
            id="reject-reason"
            rows={3}
            autoFocus
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Thông tin tài khoản chưa đầy đủ, vui lòng cập nhật MSSV rồi đăng ký lại."
          />
        </Field>
      </div>
    </Modal>
  );
}
