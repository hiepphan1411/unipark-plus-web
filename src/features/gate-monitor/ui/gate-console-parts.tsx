import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import { Modal } from '@shared/ui/Overlay';
import { Button } from '@shared/ui/Button';
import { SegmentedControl } from '@shared/ui/Chip';
import { PlateTag } from '@shared/ui/PlateTag';
import { formatDateTime } from '@shared/utils/format.utils';

import { GATE_MODES, type GateMode } from '../libs/gate-flow-run';

export function GateColumnAside({
  mode,
  onModeChange,
  onWalkIn,
  walkInStarting,
  walkInDisabled = false,
}: {
  mode: GateMode;
  onModeChange: (mode: GateMode) => void;
  onWalkIn: () => void;
  walkInStarting: boolean;
  walkInDisabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant="neutral"
        isLoading={walkInStarting}
        disabled={walkInStarting || walkInDisabled}
        title={walkInDisabled ? 'Bãi đã hết chỗ' : undefined}
        leftIcon={<Icon name="user" size={15} strokeWidth={2} />}
        onClick={onWalkIn}
      >
        Khách vãng lai
      </Button>
      <SegmentedControl size="sm" value={mode} options={GATE_MODES} onChange={onModeChange} />
    </div>
  );
}

/** Ảnh lượt mới nhất, lấp đầy khung của MonitorColumn. object-contain để không cắt mất biển số. */
export function ImageSlot({
  label,
  src,
  plate,
  emptyText,
  icon,
}: {
  label: string;
  src: string | null;
  plate?: string | null;
  emptyText: string;
  icon: 'scan' | 'car';
}) {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {src ? (
        <img src={src} alt={label} className="h-full w-full object-contain" />
      ) : (
        <div className="flex flex-col items-center gap-2 p-6 text-center">
          <Icon name={icon} size={34} strokeWidth={1.5} className="text-white/35" />
          <span className="text-[14px] text-white/65">{emptyText}</span>
        </div>
      )}
      {plate && <PlateTag plate={plate} size="lg" className="absolute bottom-3 left-3 shadow-card" />}
    </div>
  );
}

export type BannerTone = 'success' | 'warning' | 'danger' | 'muted';

export interface BannerInfo {
  tone: BannerTone;
  text: string;
}

export function Banner({ tone, text }: BannerInfo) {
  return (
    <div
      className={clsx(
        'flex items-start gap-2.5 rounded-2xl px-4 py-3 text-[14px] leading-snug',
        tone === 'success' && 'bg-success/12 font-medium text-success',
        tone === 'warning' && 'bg-warning/12 font-medium text-warning',
        tone === 'danger' && 'bg-danger/10 font-medium text-danger',
        tone === 'muted' && 'bg-main/[0.04] text-muted'
      )}
      role={tone === 'danger' ? 'alert' : undefined}
    >
      <Icon
        name={tone === 'success' ? 'check' : tone === 'muted' ? 'bell' : 'alert'}
        size={17}
        strokeWidth={2.1}
        className="mt-px shrink-0"
      />
      <span>{text}</span>
    </div>
  );
}

export function ErrorBanner({ text }: { text: string }) {
  return <Banner tone="danger" text={text} />;
}

/** 1 dòng nhãn - giá trị trong thẻ kết quả. */
export function ResultLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="shrink-0 text-[13.5px] text-muted">{label}</span>
      <span className="min-w-0 text-right text-[14.5px] text-body">{children}</span>
    </div>
  );
}

export interface AlreadyParkedNotice {
  ownerName: string | null;
  plate?: string;
  entryTime?: string;
  sessionId?: string | number;
  blockedBy?: 'CARD' | 'ACCOUNT';
  /** Lỗi 409 trả về từ xác nhận tay - BE đã ghép sẵn biển số + phiên vào câu. */
  message?: string;
}

/** Popup chặn xe vào: 1 thẻ chỉ có 1 phiên, 1 tài khoản chỉ có 1 xe trong bãi. */
export function AlreadyParkedDialog({
  notice,
  onClose,
}: {
  notice: AlreadyParkedNotice | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={notice !== null}
      title="Không cho xe vào"
      subtitle={
        notice?.blockedBy === 'CARD'
          ? 'Thẻ này còn 1 phiên gửi xe chưa kết thúc'
          : 'Thẻ hoặc tài khoản đang có xe gửi trong bãi'
      }
      width="sm"
      onClose={onClose}
      footer={
        <Button type="button" onClick={onClose}>
          Đã hiểu
        </Button>
      }
    >
      {notice && (
        <div className="flex gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger/12 text-danger">
            <Icon name="car" size={19} strokeWidth={2} />
          </span>
          <div className="flex min-w-0 flex-col gap-2 text-[15px] leading-relaxed text-body">
            {notice.plate ? (
              <p>
                {notice.blockedBy === 'CARD' ? (
                  'Thẻ vừa quẹt'
                ) : notice.ownerName ? (
                  <>
                    Tài khoản <strong className="text-main">{notice.ownerName}</strong>
                  </>
                ) : (
                  'Chủ thẻ'
                )}{' '}
                đang gắn với xe <strong className="text-main">{notice.plate}</strong> từ{' '}
                {formatDateTime(notice.entryTime)}
                {notice.sessionId !== undefined && <> (phiên #{notice.sessionId})</>}.
              </p>
            ) : (
              <p>{notice.message}</p>
            )}
            <p className="text-[14px] text-muted">
              Mỗi thẻ chỉ có 1 phiên và mỗi tài khoản chỉ gửi 1 xe trong bãi - cần check-out xe
              đó trước rồi mới cho lượt mới vào. Barrier đã được giữ đóng.
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
}
