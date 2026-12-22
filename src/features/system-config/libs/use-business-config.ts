import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';

const CONFIG_KEY = ['admin', 'business-config'] as const;

export function useBusinessConfig() {
  return useQuery({
    queryKey: CONFIG_KEY,
    queryFn: () => adminService.getBusinessConfig(),
    refetchOnMount: 'always',
  });
}

export function useUpdateBusinessConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: Record<string, number>) => adminService.updateBusinessConfig(values),
    onSuccess: (data) => {
      queryClient.setQueryData(CONFIG_KEY, data);
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
