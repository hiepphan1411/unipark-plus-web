import { useState } from 'react';
import type {
  GateTab,
  CustomerSessionInfo,
  EventLogItem,
} from '../models/iot-simulator.model';
import { PRESET_VEHICLES as PRESETS } from '../models/iot-simulator.model';
import { API_BASE_URL } from '@shared/constants/api.constants';

export function useIotSimulator() {
  const [activeTab, setActiveTab] = useState<GateTab>('CHECK_IN');
  const [selectedPreset, setSelectedPreset] = useState(PRESETS[0]); // Mặc định: Master Admin
  const [customImage, setCustomImage] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [mqttStatus, setMqttStatus] = useState<'CONNECTED' | 'DISCONNECTED' | 'PUBLISHING'>('CONNECTED');

  const [currentResult, setCurrentResult] = useState<CustomerSessionInfo | null>(null);
  const [eventLogs, setEventLogs] = useState<EventLogItem[]>([]);

  // Chọn tài khoản phương tiện mẫu
  const selectPreset = (preset: typeof PRESETS[number]) => {
    setSelectedPreset(preset);
  };

  // Thêm log vào hệ thống
  const addLog = (
    type: EventLogItem['type'],
    topic: string,
    message: string
  ) => {
    const newLog: EventLogItem = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
      timestamp: new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      type,
      topic,
      message,
    };
    setEventLogs((prev) => [newLog, ...prev.slice(0, 49)]);
  };

  // Nút duy nhất: Gửi sự kiện qua MQTT (quét thẻ & xử lý ảnh)
  const scanCardAndPublish = async () => {
    setIsPublishing(true);
    setMqttStatus('PUBLISHING');

    const topic = `unipark/gate/${activeTab.toLowerCase()}/event`;
    const payload = {
      gateId: activeTab === 'CHECK_IN' ? 'GATE_IN_01' : 'GATE_OUT_01',
      eventType: activeTab,
      cardUid: selectedPreset.cardUid,
      licensePlate: selectedPreset.plate,
      hasCapturedImage: Boolean(customImage),
      timestamp: new Date().toISOString(),
      deviceInfo: {
        rfidScannerId: 'RFID_READER_01',
        cameraStatus: 'ONLINE',
        barrierId: 'BARRIER_GATE_01',
      },
    };

    // 1. Log đẩy MQTT event
    addLog(
      'MQTT_PUB',
      topic,
      `[PUB] Thẻ RFID: ${payload.cardUid} | Biển số: ${payload.licensePlate} (${activeTab})`
    );

    try {
      // 2. Gọi API Backend (hoặc mock fallback)
      const res = await fetch(`${API_BASE_URL}/vehicle-checkin/gate-event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => null);

      let resultSession: CustomerSessionInfo;

      if (res && res.ok) {
        const data = await res.json();
        resultSession = data.session;
        addLog('GATE_RESPONSE', topic, `[RESP] ${data.message || 'Xử lý thành công'}`);
      } else {
        const now = new Date();
        const pastCheckin = new Date(now.getTime() - 2 * 60 * 60 * 1000);

        resultSession = {
          cardUid: selectedPreset.cardUid,
          licensePlateCaptured: selectedPreset.plate,
          registeredPlate: selectedPreset.plate,
          customerName: selectedPreset.name,
          userRole: selectedPreset.role,
          diemUyTin: selectedPreset.point,
          checkinTime:
            activeTab === 'CHECK_IN'
              ? now.toLocaleTimeString('vi-VN') + ' - ' + now.toLocaleDateString('vi-VN')
              : pastCheckin.toLocaleTimeString('vi-VN') + ' - ' + pastCheckin.toLocaleDateString('vi-VN'),
          checkoutTime:
            activeTab === 'CHECK_OUT'
              ? now.toLocaleTimeString('vi-VN') + ' - ' + now.toLocaleDateString('vi-VN')
              : undefined,
          durationFormatted: activeTab === 'CHECK_OUT' ? '2 giờ 15 phút' : undefined,
          feeAmount:
            activeTab === 'CHECK_OUT'
              ? selectedPreset.role === 'Sinh viên'
                ? 3000
                : selectedPreset.role === 'Giảng viên'
                  ? 0
                  : 10000
              : 0,
          paymentStatus:
            activeTab === 'CHECK_OUT'
              ? selectedPreset.role === 'Giảng viên'
                ? 'Miễn phí'
                : 'Đã thanh toán'
              : 'Miễn phí',
          barrierAction: 'OPEN',
          plateMatched: true,
        };

        addLog(
          'GATE_RESPONSE',
          topic,
          `[RESP] Hợp lệ -> MỞ BARRIER (${activeTab === 'CHECK_IN' ? 'MỜI VÀO' : 'MỜI RA'})`
        );
      }

      setCurrentResult(resultSession);
    } catch (err: unknown) {
      addLog('ERROR', topic, `[ERR] Lỗi xử lý sự kiện: ${(err as Error).message}`);
    } finally {
      setIsPublishing(false);
      setMqttStatus('CONNECTED');
    }
  };

  return {
    activeTab,
    setActiveTab,
    selectedPreset,
    customImage,
    setCustomImage,
    isPublishing,
    mqttStatus,
    currentResult,
    eventLogs,
    selectPreset,
    scanCardAndPublish,
    clearLogs: () => setEventLogs([]),
  };
}
