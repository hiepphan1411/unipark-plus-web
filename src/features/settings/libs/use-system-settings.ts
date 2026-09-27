import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';

const SETTINGS_KEY = ['admin', 'system-settings'] as const;

// ============================================================
// Cấu hình hệ thống (GET/PUT /system/settings) - chỉ Admin
// ============================================================
export function useSystemSettings(enabled: boolean) {
  return useQuery({ queryKey: SETTINGS_KEY, queryFn: () => adminService.getSettings(), enabled });
}

export function useUpdateSystemSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: Record<string, number>) => adminService.updateSettings(values),
    onSuccess: (data) => {
      queryClient.setQueryData(SETTINGS_KEY, data);
      // Sức chứa bãi ảnh hưởng số chỗ trống trên dashboard
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
