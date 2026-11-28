import { useQuery } from '@tanstack/react-query';
import { gateService } from '@shared/services/gate.service';

export function useGates() {
  const { data, isLoading } = useQuery({
    queryKey: ['vehicle-checkin', 'gates'],
    queryFn: () => gateService.listGates(),
    staleTime: 60_000,
  });

  return { gates: data ?? [], isLoading };
}
