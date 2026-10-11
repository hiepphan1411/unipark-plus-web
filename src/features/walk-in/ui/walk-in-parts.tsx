import { useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';

// ============================================================
// Mảnh giao diện riêng của màn "Khách vãng lai".
// ============================================================

/**
 * Hình trực tiếp từ ESP32-CAM (MJPEG). Trình duyệt tự giữ kết nối stream; mất kết nối thì hiện
 * hướng dẫn kiểm tra thay vì icon ảnh vỡ.
 */
export function LiveCamera({ streamUrl, active }: { streamUrl: string | null; active: boolean }) {
  const [broken, setBroken] = useState(false);

  if (!streamUrl) {
    return (
      <Placeholder
        icon="image"
        text="Chưa cấu hình stream_url cho camera khuôn mặt (bảng camera_configs, type = face)."
      />
    );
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
    <div className="relative overflow-hidden rounded-[18px] bg-black">
      <img
        src={streamUrl}
        alt="Camera khuôn mặt (trực tiếp)"
        className="max-h-72 w-full object-contain"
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
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-2.5 rounded-[18px] bg-main/[0.04] p-6 text-center">
      <Icon name={icon} size={30} strokeWidth={1.5} className="text-faint" />
      <span className="max-w-xs text-[13px] leading-snug text-muted">{text}</span>
      {action}
    </div>
  );
}

/** Ảnh minh chứng có nhãn - bấm để mở ảnh gốc ở tab mới khi cần soi kỹ. */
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

export function ResultLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <span className="shrink-0 text-[13.5px] text-muted">{label}</span>
      <span className="min-w-0 text-right text-[14.5px] text-body">{children}</span>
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

