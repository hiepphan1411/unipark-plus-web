// ============================================================
// IoT Simulator Models & Types
// ============================================================

export type GateTab = 'CHECK_IN' | 'CHECK_OUT';

export interface IotGateEventPayload {
  gateId: string;
  eventType: GateTab;
  cardUid: string;
  licensePlate: string;
  timestamp: string;
  deviceInfo: {
    rfidScannerId: string;
    cameraStatus: 'ONLINE' | 'OFFLINE';
    barrierId: string;
  };
}

export interface CustomerSessionInfo {
  cardUid: string;
  licensePlateCaptured: string;
  registeredPlate: string;
  customerName: string;
  userRole: 'Sinh viên' | 'Giảng viên' | 'Bảo vệ' | 'Khách';
  avatarUrl?: string;
  diemUyTin: number;
  checkinTime: string;
  checkoutTime?: string;
  durationFormatted?: string;
  feeAmount: number;
  paymentStatus: 'Miễn phí' | 'Đã thanh toán' | 'Chờ thanh toán';
  barrierAction: 'OPEN' | 'DENY' | 'ALERT';
  plateMatched: boolean;
}

export interface GateResponseResult {
  success: boolean;
  message: string;
  session: CustomerSessionInfo | null;
}

export interface EventLogItem {
  id: string;
  timestamp: string;
  type: 'MQTT_PUB' | 'MQTT_SUB' | 'GATE_RESPONSE' | 'ERROR';
  topic: string;
  message: string;
}

// Mẫu biển số giả lập nhanh
export const PRESET_VEHICLES = [
  { plate: '59F1-987.65', cardUid: 'RFID_ADMIN_01', name: 'Master Admin', role: 'Bảo vệ' as const, point: 100 },
  { plate: '29A-123.45', cardUid: 'RFID_STD_102', name: 'Nguyễn Văn An', role: 'Sinh viên' as const, point: 95 },
  { plate: '30E-888.88', cardUid: 'RFID_LEC_205', name: 'Trần Thị Bình', role: 'Giảng viên' as const, point: 100 },
  { plate: '51G-567.89', cardUid: 'RFID_GUEST_99', name: 'Lê Hoàng Cường', role: 'Khách' as const, point: 80 },
];
