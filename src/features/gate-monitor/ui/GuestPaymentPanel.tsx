import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@shared/ui/Button';
import { SegmentedControl } from '@shared/ui/Chip';
import { Icon } from '@shared/ui/layout';
import { walkInService } from '@shared/services/walk-in.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatMoney } from '@shared/utils/format.utils';
import { ErrorBanner } from './gate-console-parts';

type PayWay = 'qr' | 'cash';

const PAY_WAYS: { value: PayWay; label: string }[] = [
  { value: 'qr', label: 'Chuyển khoản' },
  { value: 'cash', label: 'Tiền mặt' },
];

export function GuestPaymentPanel({
  sessionId,
  plate,
  amount,
  qrCode,
  referenceCode,
}: {
  sessionId: string | number;
  plate: string | null | undefined;
  amount: number | null | undefined;
  qrCode?: string;
  referenceCode?: string;
}) {
  const [way, setWay] = useState<PayWay | null>(null);
  const hint = useQuery({
    queryKey: ['vehicle-checkin', 'walk-in', 'payment-hint', plate],
    queryFn: () => walkInService.getPaymentHint(plate ?? ''),
    enabled: !!plate,
    staleTime: 60_000,
  });
  const cash = useMutation({ mutationFn: () => walkInService.confirmCash(sessionId) });

  useEffect(() => {
    if (way === null && (hint.isFetched || !plate)) {
      setWay(hint.data?.method === 'cash' ? 'cash' : 'qr');
    }
  }, [way, hint.isFetched, hint.data, plate]);

  const current = way ?? 'qr';
  const lastWasCash = hint.data?.method === 'cash';

  return (
    <div className="flex flex-col gap-3 rounded-[18px] bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[14px] font-semibold text-main">Thu {formatMoney(amount ?? 0)}</span>
        <SegmentedControl size="sm" value={current} options={PAY_WAYS} onChange={setWay} />
      </div>
      {hint.data?.method && (
        <span className="text-[13px] text-muted">
          Lần trước biển này trả bằng {lastWasCash ? 'tiền mặt' : 'chuyển khoản'}
        </span>
      )}

      {current === 'qr' ? (
        <div className="flex flex-col items-center gap-2.5">
          {qrCode && (
            <span className="rounded-[18px] bg-white p-3">
              <img src={qrCode} alt="QR chuyển khoản" className="h-52 w-52 object-contain" />
            </span>
          )}
          {referenceCode && (
            <span className="text-[13px] text-muted">
              Mã tham chiếu: <strong className="font-mono text-main">{referenceCode}</strong>
            </span>
          )}
          <span className="flex items-center gap-1.5 text-[13px] text-muted">
            <span className="h-2 w-2 animate-status-pulse rounded-full bg-warning" />
            Nhận đủ tiền là barrier tự mở
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <span className="text-[13.5px] text-body">
            Nhận đủ {formatMoney(amount ?? 0)} tiền mặt rồi bấm xác nhận để mở barrier.
          </span>
          {cash.isError && <ErrorBanner text={resolveApiErrorMessage(cash.error)} />}
          <Button
            size="lg"
            fullWidth
            isLoading={cash.isPending}
            disabled={cash.isPending || cash.isSuccess}
            leftIcon={<Icon name="check" size={18} strokeWidth={2.2} />}
            onClick={() => cash.mutate()}
          >
            Đã nhận tiền mặt
          </Button>
        </div>
      )}
    </div>
  );
}
