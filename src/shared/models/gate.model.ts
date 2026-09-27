// ============================================================
// Gate - khớp với BE dto/gate-response.dto.ts (GET /vehicle-checkin/gates)
// ============================================================
export interface GateCameraDto {
  id: string;
  cameraCode: string;
  ipCamera: string | null;
}

export interface GateResponseDto {
  id: string;
  code: string;
  name: string;
  entryCamera: GateCameraDto | null;
  exitCamera: GateCameraDto | null;
}
