import { useState } from 'react';
import { clsx } from 'clsx';
import { PlateTag } from '@shared/ui/PlateTag';
import { Icon } from '@shared/ui/layout';
import { useAuthStore } from '@shared/store/auth.store';
import { formatDateTime } from '@shared/utils/format.utils';
import type { WalkInDirection } from '@shared/models/walk-in.model';
import { PHOTO_ACCESS_REASONS, PHOTO_REVEAL_SECONDS, usePhotoReveal } from '../libs/use-photo-reveal';

export function SessionPhoto({
  sessionId,
  direction,
  src,
  label,
  plate,
}: {
  sessionId: string;
  direction: WalkInDirection;
  src: string | null;
  label: string;
  plate: string | null;
}) {
  const user = useAuthStore((s) => s.user);
  const photo = usePhotoReveal(sessionId, direction);
  const [choosing, setChoosing] = useState(false);
  const watermark = `${user?.fullName ?? user?.email ?? 'UniPark'} | ${formatDateTime(photo.viewedAt ?? new Date().toISOString())}`;

  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <figcaption className="flex items-center justify-between gap-2 px-1">
        <span className="text-[13px] font-medium text-muted">{label}</span>
        {plate ? <PlateTag plate={plate} size="sm" /> : <span className="text-[13px] text-muted">–</span>}
      </figcaption>
      {src ? (
        <div
          className="relative aspect-video overflow-hidden rounded-[18px] bg-black select-none"
          onContextMenu={(e) => e.preventDefault()}
        >
          <img
            src={src}
            alt={`Ảnh ${label.toLowerCase()}`}
            draggable={false}
            className={clsx(
              'pointer-events-none h-full w-full object-contain transition duration-300 ease-expo',
              !photo.revealed && 'scale-110 blur-xl',
            )}
          />
          <div className="pointer-events-none absolute inset-0 flex -rotate-[24deg] flex-col items-center justify-center gap-6">
            {[0, 1, 2].map((row) => (
              <span key={row} className="text-[12px] font-semibold whitespace-nowrap text-white/45">
                {watermark}
              </span>
            ))}
          </div>
          {!photo.revealed && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center">
              {choosing ? (
                <>
                  <span className="text-[13px] font-medium text-white/85">Lý do xem rõ ảnh</span>
                  <div className="flex flex-wrap justify-center gap-2">
                    {PHOTO_ACCESS_REASONS.map((reason) => (
                      <button
                        key={reason.value}
                        type="button"
                        disabled={photo.isRevealing}
                        className="rounded-full bg-white/90 px-3.5 py-1.5 text-[13px] font-semibold text-black disabled:opacity-60"
                        onClick={() => photo.reveal(reason.value, { onSuccess: () => setChoosing(false) })}
                      >
                        {reason.label}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="text-[13px] text-white/70" onClick={() => setChoosing(false)}>
                    Huỷ
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="flex items-center gap-1.5 rounded-full bg-black/55 px-4 py-2 text-[13px] font-semibold text-white backdrop-blur-md"
                  onClick={() => setChoosing(true)}
                >
                  <Icon name="shield" size={15} />
                  Xem rõ
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="grid aspect-video place-items-center rounded-[18px] bg-surface text-[13px] text-muted">
          <span className="flex flex-col items-center gap-1.5">
            <Icon name="image" size={24} className="text-faint" />
            Không có ảnh
          </span>
        </div>
      )}
      {src && photo.revealed && (
        <div className="flex items-center justify-between gap-2 px-1 text-[12px] text-muted">
          <span>Đã ghi nhật ký, tự làm mờ lại sau {PHOTO_REVEAL_SECONDS} giây</span>
          <button type="button" className="font-semibold text-brand" onClick={photo.hide}>
            Làm mờ ngay
          </button>
        </div>
      )}
      {photo.errorMessage && <span className="px-1 text-[12px] text-danger">{photo.errorMessage}</span>}
    </figure>
  );
}
