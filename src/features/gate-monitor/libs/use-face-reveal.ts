import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { walkInService } from '@shared/services/walk-in.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { FaceAccessReason, WalkInResult } from '@shared/models/walk-in.model';

export const FACE_REVEAL_SECONDS = 60;

export const FACE_ACCESS_REASONS: { value: FaceAccessReason; label: string }[] = [
  { value: 'face_mismatch', label: 'Khuôn mặt không khớp' },
  { value: 'complaint', label: 'Khách khiếu nại' },
  { value: 'incident', label: 'Xử lý sự cố' },
];

export function useFaceReveal(result: WalkInResult) {
  const [viewedAt, setViewedAt] = useState<string | null>(null);

  const reveal = useMutation({
    mutationFn: (reason: FaceAccessReason) =>
      walkInService.recordFaceAccess({
        runId: result.runId,
        sessionId: result.session?.id,
        direction: result.direction,
        reason,
      }),
    onSuccess: ({ viewedAt: at }) => setViewedAt(at),
  });

  useEffect(() => {
    setViewedAt(null);
  }, [result.runId]);

  useEffect(() => {
    if (!viewedAt) return;
    const timer = window.setTimeout(() => setViewedAt(null), FACE_REVEAL_SECONDS * 1000);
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
