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
          <button type="button" className="text-xs font-semibold text-brand" onClick={() => setBroken(false)}>
            Thử lại
          </button>
        }
      />
    );
  }
  return (
    <div className="relative overflow-hidden rounded-2xl border border-subtle bg-ink">
      <img
        src={streamUrl}
        alt="Camera khuôn mặt (trực tiếp)"
        className="max-h-72 w-full object-contain"
        onError={() => setBroken(true)}
      />
      <span
        className={clsx(
          'absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold',
          active ? 'bg-danger text-on-ink' : 'bg-ink-soft text-on-ink',
        )}
      >
        <span className={clsx('h-1.5 w-1.5 rounded-full bg-on-ink', active && 'animate-pulse')} />
        {active ? 'ĐANG CHỤP' : 'TRỰC TIẾP'}
      </span>
    </div>
  );
}

function Placeholder({ icon, text, action }: { icon: IconName; text: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border border-subtle bg-accent p-6 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-surface text-muted">
        <Icon name={icon} size={20} strokeWidth={1.7} />
      </span>
      <span className="max-w-xs text-xs text-muted">{text}</span>
      {action}
    </div>
  );
}

/** Ảnh minh chứng có nhãn - bấm để mở ảnh gốc ở tab mới khi cần soi kỹ. */
export function EvidenceImage({ label, src }: { label: string; src: string | null | undefined }) {
  return (
    <figure className="flex min-w-0 flex-col gap-1.5">
      <figcaption className="text-xs font-semibold text-muted">{label}</figcaption>
      {src ? (
        <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-subtle bg-accent">
          <img src={src} alt={label} className="h-36 w-full object-contain" />
        </a>
      ) : (
        <div className="grid h-36 place-items-center rounded-xl border border-dashed border-strong bg-accent text-xs text-muted">
          Không có ảnh
        </div>
      )}
    </figure>
  );
}

export function ResultLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className="shrink-0 text-xs text-muted">{label}</span>
      <span className="min-w-0 text-right text-sm text-body">{children}</span>
    </div>
  );
}

export function Notice({ tone, children }: { tone: 'success' | 'warning' | 'danger' | 'info'; children: ReactNode }) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : undefined}
      className={clsx(
        'flex items-start gap-2.5 rounded-lg border p-3 text-sm',
        tone === 'success' && 'border-success/20 bg-success/10 text-success',
        tone === 'warning' && 'border-warning/20 bg-warning/10 text-warning',
        tone === 'danger' && 'border-danger/20 bg-danger/10 text-danger',
        tone === 'info' && 'border-info/20 bg-info/10 text-info',
      )}
    >
      <Icon name={tone === 'success' ? 'check' : 'bell'} size={16} strokeWidth={2} className="mt-0.5 shrink-0" />
      <span className="min-w-0">{children}</span>
    </div>
  );
}

/** Công tắc bật/tắt (cùng kiểu với trang Cài đặt). */
export function Switch({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ease-expo',
        'focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:outline-none disabled:opacity-50',
        checked ? 'bg-brand' : 'bg-strong',
      )}
    >
      <span
        className={clsx(
          'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-surface shadow-card transition-transform duration-300 ease-expo',
          checked && 'translate-x-5',
        )}
      />
    </button>
  );
}
