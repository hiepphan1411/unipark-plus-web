import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import { Modal } from '@shared/ui/Overlay';
import { Button } from '@shared/ui/Button';
import { formatDateTime } from '@shared/utils/format.utils';

// ============================================================
// Mảnh giao diện dùng chung cho 2 cột vào/ra của màn giám sát cổng.
// ============================================================

export function ImageSlot({
  label,
  src,
  emptyText,
  icon,
}: {
  label: string;
  src: string | null;
  emptyText: string;
  icon: 'scan' | 'car';
}) {
  return (
    <div>
      <span className="mb-1.5 block px-1 text-[13px] font-medium text-muted">{label}</span>
      <div
        className={clsx(
          'flex min-h-[200px] items-center justify-center overflow-hidden rounded-[18px]',
          src ? 'bg-black' : 'bg-main/[0.04]'
        )}
      >
        {src ? (
          <img src={src} alt={label} className="max-h-64 w-full object-contain" />
        ) : (
          <div className="flex flex-col items-center gap-2 p-6 text-center">
            <Icon name={icon} size={30} strokeWidth={1.5} className="text-faint" />
            <span className="text-[13px] text-muted">{emptyText}</span>
          </div>
        )}
      </div>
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
    <div className="flex items-baseline justify-between gap-3 py-2">
      <span className="shrink-0 text-[13.5px] text-muted">{label}</span>
      <span className="min-w-0 text-right text-[14.5px] text-body">{children}</span>
    </div>
  );
}

/**
 * Khu "Xử lý thủ công" - thu gọn mặc định vì luồng chạy tự động; chỉ tự mở (và tô cảnh báo) khi
 * AI thất bại 3 lần hoặc có người bấm nút khẩn cấp vật lý tại cổng.
 */
export function ManualSection({
  open,
  needsAttention,
  onToggle,
  hint,
  children,
}: {
  open: boolean;
  needsAttention: boolean;
  onToggle: () => void;
  hint: string;
  children: ReactNode;
}) {
  return (
    <div
      className={clsx(
        'rounded-[20px] transition-colors duration-300 ease-expo',
        needsAttention ? 'bg-warning/10 ring-1 ring-warning/35' : 'bg-main/[0.035]'
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
      >
        <Icon
          name="edit"
          size={19}
          strokeWidth={1.9}
          className={clsx('shrink-0', needsAttention ? 'text-warning' : 'text-brand')}
        />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold tracking-[-.015em] text-main">Xử lý thủ công</span>
          <span className="mt-0.5 block truncate text-[13px] text-muted">{hint}</span>
        </span>
        <span className="shrink-0 rounded-full bg-brand-soft px-3 py-1 text-[13px] font-semibold text-brand">
          {open ? 'Thu gọn' : 'Mở'}
        </span>
      </button>
      {open && <div className="flex flex-col gap-4 border-t border-subtle px-4 py-4">{children}</div>}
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
