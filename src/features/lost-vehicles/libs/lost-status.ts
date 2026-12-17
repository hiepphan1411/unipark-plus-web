import type { ChipTone } from '@shared/ui/Chip';
import type { LostVehicleStatus } from '@shared/models/lost-vehicle.model';

export const LOST_STATUS_TONE: Record<LostVehicleStatus, ChipTone> = {
  OPEN: 'danger',
  INVESTIGATING: 'warning',
  FOUND: 'success',
  CONFIRMED_LOST: 'danger',
  CANCELLED: 'neutral',
};
