import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import type { PackagePayload } from '@shared/models/admin.model';

const PACKAGES_KEY = ['admin', 'packages'] as const;

// ============================================================
// Hook dữ liệu màn Quản lý gói dịch vụ
// ============================================================
export function usePackageList() {
  return useQuery({ queryKey: PACKAGES_KEY, queryFn: () => adminService.listPackages() });
}

export function usePackageMutations() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: PACKAGES_KEY });
  const create = useMutation({ mutationFn: (payload: PackagePayload) => adminService.createPackage(payload), onSuccess: refresh });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<PackagePayload> }) => adminService.updatePackage(id, payload),
    onSuccess: refresh,
  });
  const setVisibility = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.setPackageVisibility(id, isActive),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: number) => adminService.deletePackage(id),
    onSuccess: refresh,
    onError: (error: unknown) => {
      if ((error as { response?: { status?: number } }).response?.status === 409) refresh();
    },
  });
  return { create, update, setVisibility, remove };
}
