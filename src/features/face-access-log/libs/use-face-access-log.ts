import { useQuery } from '@tanstack/react-query';
import { walkInService } from '@shared/services/walk-in.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';

export function useFaceAccessLog() {
  const query = useQuery({
    queryKey: ['vehicle-checkin', 'walk-in', 'face-access'],
    queryFn: () => walkInService.listFaceAccess(),
  });

  return {
    entries: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
    errorMessage: query.isError ? resolveApiErrorMessage(query.error) : null,
  };
}
