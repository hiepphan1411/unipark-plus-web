import { useMutation, useQuery } from '@tanstack/react-query';
import { walkInService } from '@shared/services/walk-in.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { WalkInConfig, WalkInDirection } from '@shared/models/walk-in.model';

export function missingWalkInCameras(config: WalkInConfig): string[] {
  return [
    !config.faceCamera?.captureUrl && 'khuôn mặt',
    !config.entryPlateCamera?.captureUrl && 'biển số cổng vào',
    !config.exitPlateCamera?.captureUrl && 'biển số cổng ra',
  ].filter((name): name is string => !!name);
}

export function useWalkIn(onStarted: (direction: WalkInDirection, runId: string) => void) {
  const { data: config } = useQuery({
    queryKey: ['vehicle-checkin', 'walk-in', 'config'],
    queryFn: () => walkInService.getConfig(),
  });

  const start = useMutation({
    mutationFn: (direction: WalkInDirection) => walkInService.start(direction),
    onSuccess: ({ runId }, direction) => onStarted(direction, runId),
  });

  const cancel = useMutation({
    mutationFn: (direction: WalkInDirection) => walkInService.cancel(direction),
  });

  const error = start.error ?? cancel.error;

  return {
    config: config ?? null,
    start: start.mutate,
    startingDirection: start.isPending ? start.variables : null,
    cancel: cancel.mutate,
    errorMessage: error ? resolveApiErrorMessage(error) : null,
  };
}
