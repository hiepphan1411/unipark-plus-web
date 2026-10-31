import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminService } from "@shared/services/admin.service";
import type {
  ListSystemParametersQuery,
  CreateSystemParameterPayload,
  UpdateSystemParameterPayload,
} from "@shared/models/admin.model";

export const SYSTEM_PARAMETERS_KEY = ["admin", "system-parameters"] as const;

export function useSystemParameters(query: ListSystemParametersQuery = {}) {
  return useQuery({
    queryKey: [...SYSTEM_PARAMETERS_KEY, query],
    queryFn: () => adminService.listSystemParameters(query),
  });
}

export function useSystemParameterMutations() {
  const queryClient = useQueryClient();
  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: SYSTEM_PARAMETERS_KEY });
  const create = useMutation({
    mutationFn: (payload: CreateSystemParameterPayload) =>
      adminService.createSystemParameter(payload),
    onSuccess: refresh,
  });
  const update = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: UpdateSystemParameterPayload;
    }) => adminService.updateSystemParameter(id, payload),
    onSuccess: refresh,
  });
  return { create, update };
}
