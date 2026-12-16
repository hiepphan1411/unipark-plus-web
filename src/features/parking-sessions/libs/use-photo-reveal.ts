import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { walkInService } from '@shared/services/walk-in.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { FaceAccessReason, WalkInDirection } from '@shared/models/walk-in.model';

export const PHOTO_REVEAL_SECONDS = 60;

export const PHOTO_ACCESS_REASONS: { value: FaceAccessReason; label: string }[] = [
  { value: 'complaint', label: 'Khách khiếu nại' },
  { value: 'incident', label: 'Xử lý sự cố' },
  { value: 'audit', label: 'Đối soát lượt gửi xe' },
];

/**
 * Ảnh lúc vào/ra trong lịch sử thường dính mặt người lái - mờ mặc định, xem rõ phải chọn lý do và
 * ghi được nhật ký trước (ghi lỗi thì giữ mờ), sau 60 giây tự mờ lại. Màn cổng trực tiếp không dùng
 * hook này vì bảo vệ cần nhìn rõ xe đang đứng trước barrier.
 */
export function usePhotoReveal(sessionId: string, direction: WalkInDirection) {
  const [viewedAt, setViewedAt] = useState<string | null>(null);

  const reveal = useMutation({
    mutationFn: (reason: FaceAccessReason) =>
      walkInService.recordFaceAccess({ source: 'history', sessionId, direction, reason }),
    onSuccess: ({ viewedAt: at }) => setViewedAt(at),
  });

  useEffect(() => {
    setViewedAt(null);
  }, [sessionId]);

  useEffect(() => {
    if (!viewedAt) return;
    const timer = window.setTimeout(() => setViewedAt(null), PHOTO_REVEAL_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [viewedAt]);

  return {
    revealed: viewedAt !== null,
    viewedAt,
    reveal: reveal.mutate,
    isRevealing: reveal.isPending,
    errorMessage: reveal.error ? resolveApiErrorMessage(reveal.error) : null,
    hide: () => setViewedAt(null),
  };
}
