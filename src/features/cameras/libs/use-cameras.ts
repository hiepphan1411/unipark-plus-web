import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { CameraPayload } from '@shared/models/admin.model';

const CAMERAS_KEY = ['admin', 'cameras'] as const;
const LIVE_INTERVAL_MS = 2000;

// ============================================================
// Hook dữ liệu màn Cấu hình camera
// ============================================================
export function useCameraList() {
  return useQuery({ queryKey: CAMERAS_KEY, queryFn: () => adminService.listCameras() });
}

export function useCameraMutations() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: CAMERAS_KEY });
  const create = useMutation({ mutationFn: (payload: CameraPayload) => adminService.createCamera(payload), onSuccess: refresh });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CameraPayload> }) => adminService.updateCamera(id, payload),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: (id: string) => adminService.deleteCamera(id), onSuccess: refresh });
  return { create, update, remove };
}

// Ảnh camera cần gửi kèm token nên tải blob rồi tạo object URL; bật live thì chụp lại mỗi 2 giây
export function useCameraSnapshot(cameraId: string | null, live: boolean) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const currentUrl = useRef<string | null>(null);

  useEffect(() => {
    if (!cameraId) return;
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      try {
        const blob = await adminService.cameraSnapshot(cameraId);
        if (cancelled) return;
        const next = URL.createObjectURL(blob);
        if (currentUrl.current) URL.revokeObjectURL(currentUrl.current);
        currentUrl.current = next;
        setUrl(next);
        setError(null);
      } catch (err) {
        if (!cancelled) setError(resolveApiErrorMessage(err));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    const timer = live ? setInterval(() => void load(), LIVE_INTERVAL_MS) : undefined;
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [cameraId, live]);

  // Đổi camera thì bỏ ảnh cũ để không vẽ ROI lên nhầm khung hình
  useEffect(() => {
    return () => {
      if (currentUrl.current) URL.revokeObjectURL(currentUrl.current);
      currentUrl.current = null;
      setUrl(null);
      setError(null);
    };
  }, [cameraId]);

  return { url, error, isLoading };
}
