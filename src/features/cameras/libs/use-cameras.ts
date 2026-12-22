import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { CameraPayload } from '@shared/models/admin.model';

const CAMERAS_KEY = ['admin', 'cameras'] as const;
// Nghỉ giữa 2 ảnh, tính từ lúc ảnh trước về (không chồng request) - nhịp thật do đường mạng quyết định
const LIVE_INTERVAL_MS = 400;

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
  const scan = useMutation({ mutationFn: () => adminService.scanCameras(), onSuccess: refresh });
  return { create, update, remove, scan };
}

// Ảnh camera cần gửi kèm token nên tải blob rồi tạo object URL; bật live thì chụp lại ngay sau khi
// ảnh trước về xong (nghỉ LIVE_INTERVAL_MS). Không dùng setInterval: ESP32-CAM xử lý từng request một, đường qua ngrok chậm
// hơn 2 giây là request chồng lên nhau, hàng đợi trên camera dài mãi và mọi lượt chụp đều timeout.
// captureUrl chỉ để chụp lại khi IP camera vừa đổi (sau khi quét), backend tự biết URL theo id.
export function useCameraSnapshot(cameraId: string | null, live: boolean, captureUrl?: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const currentUrl = useRef<string | null>(null);

  useEffect(() => {
    if (!cameraId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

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
        if (!cancelled) {
          setIsLoading(false);
          if (live) timer = setTimeout(() => void load(), LIVE_INTERVAL_MS);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [cameraId, live, captureUrl]);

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
