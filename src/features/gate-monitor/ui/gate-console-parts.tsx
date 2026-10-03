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
      <span className="form-label mb-2 block">{label}</span>
      <div className="flex min-h-[200px] items-center justify-center overflow-hidden rounded-2xl border border-subtle bg-accent">
        {src ? (
          <img src={src} alt={label} className="max-h-64 w-full object-contain" />
        ) : (
          <div className="flex flex-col items-center gap-2 p-6 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-surface text-muted">
              <Icon name={icon} size={22} strokeWidth={1.7} />
            </span>
            <span className="text-xs text-muted">{emptyText}</span>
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
        'flex items-start gap-2.5 rounded-lg border p-3 text-sm',
        tone === 'success' && 'border-success/20 bg-success/10 text-success',
        tone === 'warning' && 'border-warning/20 bg-warning/10 text-warning',
        tone === 'danger' && 'border-danger/20 bg-danger/10 text-danger',
        tone === 'muted' && 'border-subtle bg-accent text-muted'
      )}
      role={tone === 'danger' ? 'alert' : undefined}
    >
      <Icon
        name={tone === 'success' ? 'check' : 'bell'}
        size={16}
        strokeWidth={2}
        className="mt-0.5 shrink-0"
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
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className="shrink-0 text-xs text-muted">{label}</span>
      <span className="min-w-0 text-right text-sm text-body">{children}</span>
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
        'rounded-xl border transition-colors duration-300 ease-expo',
        needsAttention ? 'border-warning/40 bg-warning/5' : 'border-subtle'
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left"
      >
        <span
          className={clsx(
            'grid h-7 w-7 shrink-0 place-items-center rounded-lg',
            needsAttention ? 'bg-warning/15 text-warning' : 'bg-accent text-muted'
          )}
        >
          <Icon name="edit" size={14} strokeWidth={2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-main">Xử lý thủ công</span>
          <span className="block truncate text-xs text-muted">{hint}</span>
        </span>
        <span className="shrink-0 text-xs font-semibold text-brand">{open ? 'Thu gọn' : 'Mở'}</span>
      </button>
      {open && <div className="flex flex-col gap-4 border-t border-subtle px-3.5 py-4">{children}</div>}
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
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger/10 text-danger">
            <Icon name="car" size={18} strokeWidth={2} />
          </span>
          <div className="flex min-w-0 flex-col gap-2 text-sm text-body">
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
            <p className="text-muted">
              Mỗi thẻ chỉ có 1 phiên và mỗi tài khoản chỉ gửi 1 xe trong bãi - cần check-out xe
              đó trước rồi mới cho lượt mới vào. Barrier đã được giữ đóng.
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
}
