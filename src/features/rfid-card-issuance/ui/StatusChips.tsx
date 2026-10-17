import { Chip } from '@shared/ui/Chip';
import type { RfidBatchStatus, RfidRequestStatus } from '@shared/models/admin.model';
import { BATCH_STATUS, REQUEST_STATUS } from '../libs/rfid-issuance.labels';

export function BatchStatusChip({ status }: { status: RfidBatchStatus }) {
  const { label, tone } = BATCH_STATUS[status];
  return (
    <Chip tone={tone} dot>
      {label}
    </Chip>
  );
}

export function RequestStatusChip({ status }: { status: RfidRequestStatus }) {
  const { label, tone } = REQUEST_STATUS[status];
  return <Chip tone={tone}>{label}</Chip>;
}
