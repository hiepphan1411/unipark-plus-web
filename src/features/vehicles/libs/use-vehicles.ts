import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import type { PageQuery, VehicleType } from '@shared/models/admin.model';

const VEHICLES_KEY = ['admin', 'vehicles'] as const;

// ============================================================
// Hook dữ liệu màn Quản lý phương tiện
// ============================================================
export function useVehicleList(query: PageQuery & { vehicleType?: VehicleType }) {
  return useQuery({
    queryKey: [...VEHICLES_KEY, query],
    queryFn: () => adminService.listVehicles(query),
    placeholderData: keepPreviousData,
  });
}

export function useVehicleMutations() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: VEHICLES_KEY });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { plate?: string; vehicleType?: VehicleType; brandName?: string } }) =>
      adminService.updateVehicle(id, payload),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: (id: number) => adminService.deleteVehicle(id), onSuccess: refresh });
  return { update, remove };
}
