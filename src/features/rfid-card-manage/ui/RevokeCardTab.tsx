import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRfidCardLookup } from '../libs/use-rfid-card-lookup';
import { useRevokeRfidCard } from '../libs/use-revoke-rfid-card';
import { Avatar } from '@shared/ui/Avatar';
import { Input } from '@shared/ui/Input';
import { Button } from '@shared/ui/Button';
import { Icon, Panel } from '@shared/ui/layout';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';

interface RevokeCardTabProps {
  /** UID mang sẵn từ tab Gán thẻ khi bấm "Sang tab Hủy thẻ" (rỗng nếu vào trực tiếp) */
  initialCardUid: string;
}

// ============================================================
// RevokeCardTab - map GET /vehicle-checkin/rfid-cards/:cardUid (tra cứu) +
// DELETE /vehicle-checkin/rfid-cards/:cardUid (hủy).
// ============================================================
export function RevokeCardTab({ initialCardUid }: RevokeCardTabProps) {
  const [cardUid, setCardUid] = useState(initialCardUid);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const queryClient = useQueryClient();

  const trimmedUid = cardUid.trim();
  const { card, isLooking } = useRfidCardLookup(cardUid);
  const { revoke, isSuccess, isLoading, errorMessage, reset } = useRevokeRfidCard();

  const handleCardUidChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCardUid(e.target.value);
    reset();
  };

  const handleConfirmRevoke = () => {
    revoke(trimmedUid, {
      onSuccess: () => {
        setConfirmOpen(false);
        queryClient.invalidateQueries({
          queryKey: ['vehicle-checkin', 'rfid-card-lookup', trimmedUid],
        });
      },
    });
  };

  return (
    <Panel>
      <div className="flex flex-col gap-5">
        <Input
          id="rfid-revoke-card-uid"
          label="UID thẻ RFID cần hủy"
          placeholder="Vd: A1B2C3D4"
          value={cardUid}
          onChange={handleCardUidChange}
        />

        {trimmedUid.length > 0 && isLooking && (
          <p className="px-1 text-[13px] text-muted">Đang tra cứu thẻ…</p>
        )}

        {!isLooking && card && !card.exists && (
          <p className="px-1 text-[14px] text-muted">Không tìm thấy thẻ này, không có gì để hủy.</p>
        )}

        {!isLooking && card?.exists && card.owner === null && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-main/[0.04] px-4 py-3 text-[14px] text-body">
            <Icon name="check" size={17} strokeWidth={2.2} className="shrink-0 text-muted" />
            <span>Thẻ này hiện chưa gán cho ai, không cần hủy.</span>
          </div>
        )}

        {!isLooking && card?.owner && (
          <>
            <div className="flex items-center gap-3 rounded-2xl bg-main/[0.035] px-3 py-2.5">
              <Avatar name={card.owner.fullName ?? card.owner.email} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium tracking-[-.01em] text-main">
                  {card.owner.fullName ?? card.owner.email}
                </span>
                <span className="mt-0.5 block truncate text-[13px] text-muted">
                  {card.owner.email}
                  {card.owner.phoneNumber ? `, ${card.owner.phoneNumber}` : ''}
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-[12px] font-semibold text-muted">Chủ thẻ</span>
            </div>

            {errorMessage && (
              <div
                className="flex items-start gap-2.5 rounded-2xl bg-danger/10 px-4 py-3 text-[14px] font-medium text-danger"
                role="alert"
              >
                <Icon name="alert" size={17} strokeWidth={2} className="mt-px shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <Button variant="danger" size="lg" fullWidth type="button" onClick={() => setConfirmOpen(true)}>
              Hủy thẻ
            </Button>
          </>
        )}

        {isSuccess && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-success/10 px-4 py-3 text-[14px] text-success">
            <Icon name="check" size={17} strokeWidth={2.4} className="shrink-0" />
            <span>
              Đã hủy thẻ <strong>{trimmedUid}</strong>. UID này có thể được gán lại cho bất kỳ ai.
            </span>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận hủy thẻ"
        tone="danger"
        message={
          card?.owner && (
            <>
              Hủy thẻ <strong>{trimmedUid}</strong> đang gán cho{' '}
              <strong>{card.owner.fullName ?? card.owner.email}</strong>? Thao tác không thể hoàn
              tác - UID này có thể được gán lại cho bất kỳ ai sau đó.
            </>
          )
        }
        confirmLabel="Hủy thẻ"
        isConfirming={isLoading}
        onConfirm={handleConfirmRevoke}
        onCancel={() => setConfirmOpen(false)}
      />
    </Panel>
  );
}
