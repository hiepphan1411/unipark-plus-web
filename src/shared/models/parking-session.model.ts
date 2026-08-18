// ============================================================
// ParkingSession - khớp với BE ParkingSessionResponseDto
// ============================================================
export type ParkingSessionStatus = 'checked_in' | 'checked_out';

export interface ParkingSessionResponseDto {
  id: number;
  userId: number | null;
  vehicleId: number;
  entryTime: string; // ISO date string từ JSON
  exitTime: string | null;
  entryPlate: string;
  exitPlate: string | null;
  entryImage: string | null; // data URI JPEG (base64)
  exitImage: string | null;
  status: ParkingSessionStatus;
  feeToBePaid: number | null;
}

export interface CreateParkingSessionPayload {
  image: File;
  userId?: number;
}
