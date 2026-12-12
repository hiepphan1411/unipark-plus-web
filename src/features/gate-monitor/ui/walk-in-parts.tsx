import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import type { FaceAccessReason } from '@shared/models/walk-in.model';
import { FACE_ACCESS_REASONS, FACE_REVEAL_SECONDS } from '../libs/use-face-reveal';

export function LiveCamera({ streamUrl, active }: { streamUrl: string | null; active: boolean }) {
  const [broken, setBroken] = useState(false);

  if (!streamUrl) {
    return <Placeholder icon="image" text="Chưa cấu hình URL xem trực tiếp cho camera khuôn mặt." />;
  }
  if (broken) {
    return (
      <Placeholder
        icon="close"
        text={`Không mở được hình trực tiếp từ ${streamUrl} - kiểm tra ESP32-CAM đã bật và cùng mạng.`}
        action={
          <button
            type="button"
            className="rounded-full bg-brand-soft px-3.5 py-1.5 text-[13px] font-semibold text-brand"
            onClick={() => setBroken(false)}
          >
            Thử lại
          </button>
        }
      />
    );
  }
  return (
    <div className="absolute inset-0 bg-black">
      <img
        src={streamUrl}
        alt="Camera khuôn mặt (trực tiếp)"
        className="h-full w-full object-contain"
        onError={() => setBroken(true)}
      />
      <span
        className={clsx(
          'absolute top-3 left-3 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-md',
          active ? 'bg-danger' : 'bg-black/50',
        )}
      >
        <span className={clsx('h-1.5 w-1.5 rounded-full bg-white', active && 'animate-pulse')} />
        {active ? 'Đang chụp' : 'Trực tiếp'}
      </span>
    </div>
  );
}

function Placeholder({ icon, text, action }: { icon: IconName; text: string; action?: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-6 text-center">
      <Icon name={icon} size={30} strokeWidth={1.5} className="text-white/35" />
      <span className="max-w-xs text-[13px] leading-snug text-white/65">{text}</span>
      {action}
    </div>
  );
}

export function EvidenceImage({ label, src }: { label: string; src: string | null | undefined }) {
  return (
    <figure className="flex min-w-0 flex-col gap-1.5">
      <figcaption className="px-1 text-[13px] font-medium text-muted">{label}</figcaption>
      {src ? (
        <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-[14px] bg-black">
          <img src={src} alt={label} className="h-36 w-full object-contain" />
        </a>
      ) : (
        <div className="grid h-36 place-items-center rounded-[14px] bg-main/[0.04] text-[13px] text-muted">Không có ảnh</div>
      )}
    </figure>
  );
}

export function FaceEvidence({
  label,
  src,
  revealed,
  watermark,
}: {
  label: string;
  src: string | null | undefined;
  revealed: boolean;
  watermark: string;
}) {
  return (
    <figure className="flex min-w-0 flex-col gap-1.5">
      <figcaption className="px-1 text-[13px] font-medium text-muted">{label}</figcaption>
      {src ? (
        <div
          className="relative overflow-hidden rounded-[14px] bg-black select-none"
          onContextMenu={(e) => e.preventDefault()}
        >
          <img
            src={src}
            alt={label}
            draggable={false}
            className={clsx(
              'pointer-events-none h-36 w-full object-contain transition duration-300 ease-expo',
              !revealed && 'scale-110 blur-xl',
            )}
          />
          <div className="pointer-events-none absolute inset-0 flex -rotate-[24deg] flex-col items-center justify-center gap-5">
            {[0, 1, 2].map((row) => (
              <span key={row} className="text-[11px] font-semibold whitespace-nowrap text-white/45">
                {watermark}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid h-36 place-items-center rounded-[14px] bg-main/[0.04] text-[13px] text-muted">Không có ảnh</div>
      )}
    </figure>
  );
}

export function FaceRevealBar({
  revealed,
  isRevealing,
  errorMessage,
  onReveal,
  onHide,
}: {
  revealed: boolean;
  isRevealing: boolean;
  errorMessage: string | null;
  onReveal: (reason: FaceAccessReason) => void;
  onHide: () => void;
}) {
  const [choosing, setChoosing] = useState(false);

  useEffect(() => {
    if (revealed) setChoosing(false);
  }, [revealed]);

  if (revealed) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-main/[0.04] px-4 py-2.5 text-[13px] text-muted">
        <span>Đã ghi nhật ký lượt xem, ảnh tự làm mờ lại sau {FACE_REVEAL_SECONDS} giây</span>
        <button type="button" className="font-semibold text-brand" onClick={onHide}>
          Làm mờ ngay
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl bg-main/[0.04] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
        <span>Ảnh khuôn mặt đang được làm mờ để bảo vệ dữ liệu cá nhân</span>
        {!choosing && (
          <button type="button" className="font-semibold text-brand" onClick={() => setChoosing(true)}>
            Xem rõ
          </button>
        )}
      </div>
      {choosing && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-medium text-body">Lý do xem:</span>
          {FACE_ACCESS_REASONS.map((reason) => (
            <button
              key={reason.value}
              type="button"
              disabled={isRevealing}
              className="rounded-full bg-brand-soft px-3.5 py-1.5 text-[13px] font-semibold text-brand disabled:opacity-60"
              onClick={() => onReveal(reason.value)}
            >
              {reason.label}
            </button>
          ))}
          <button type="button" className="px-2 text-[13px] text-muted" onClick={() => setChoosing(false)}>
            Huỷ
          </button>
        </div>
      )}
      {errorMessage && <span className="text-[13px] text-danger">{errorMessage}</span>}
    </div>
  );
}

export function Notice({ tone, children }: { tone: 'success' | 'warning' | 'danger' | 'info'; children: ReactNode }) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : undefined}
      className={clsx(
        'flex items-start gap-2.5 rounded-2xl px-4 py-3 text-[14px] leading-snug font-medium',
        tone === 'success' && 'bg-success/12 text-success',
        tone === 'warning' && 'bg-warning/12 text-warning',
        tone === 'danger' && 'bg-danger/10 text-danger',
        tone === 'info' && 'bg-info/10 text-info',
      )}
    >
      <Icon
        name={tone === 'success' ? 'check' : tone === 'info' ? 'bell' : 'alert'}
        size={17}
        strokeWidth={2.1}
        className="mt-px shrink-0"
      />
      <span className="min-w-0">{children}</span>
    </div>
  );
}

