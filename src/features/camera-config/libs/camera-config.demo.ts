// ============================================================
// Demo data cho Camera Config
// TODO: GET /admin/cameras
// TODO: PATCH /admin/cameras/:id/config
// ============================================================

export interface CameraConfig {
  id: string;
  cameraId: string;
  role: 'entry' | 'exit' | 'surveillance';
  ipAddress: string;
  status: 'online' | 'offline';
  angleThreshold: number;
}

export const DEMO_CAMERAS_CONFIG: CameraConfig[] = [
  { id: '1', cameraId: 'CAM-IN-01', role: 'entry', ipAddress: '192.168.1.101', status: 'online', angleThreshold: 0 },
  { id: '2', cameraId: 'CAM-OUT-01', role: 'exit', ipAddress: '192.168.1.102', status: 'online', angleThreshold: 0 },
  { id: '3', cameraId: 'CAM-SRV-01', role: 'surveillance', ipAddress: '192.168.1.103', status: 'online', angleThreshold: 15 },
  { id: '4', cameraId: 'CAM-SRV-02', role: 'surveillance', ipAddress: '192.168.1.104', status: 'offline', angleThreshold: 15 },
];
