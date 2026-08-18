import { useState } from 'react';
import type {
  GateTab,
  CustomerSessionInfo,
  EventLogItem,
} from '../models/iot-simulator.model';
import { PRESET_VEHICLES as PRESETS } from '../models/iot-simulator.model';
import { vehicleCheckinService } from '@shared/services/vehicle-checkin.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { ParkingSessionResponseDto } from '@shared/models/parking-session.model';

export function useIotSimulator() {
  const [activeTab, setActiveTab] = useState<GateTab>('CHECK_IN');
  const [selectedPreset, setSelectedPreset] = useState(PRESETS[0]); // Mặc định: Master Admin
  const [customImage, setCustomImage] = useState<string | null>(null);
  const [customImageFile, setCustomImageFile] = useState<File | null>(null);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [mqttStatus, setMqttStatus] = useState<'CONNECTED' | 'DISCONNECTED' | 'PUBLISHING'>('CONNECTED');

  const [currentResult, setCurrentResult] = useState<CustomerSessionInfo | null>(null);
  const [checkinResult, setCheckinResult] = useState<ParkingSessionResponseDto | null>(null);
  const [checkinError, setCheckinError] = useState<string | null>(null);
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
    const topic = `unipark/gate/${activeTab.toLowerCase()}/event`;

    if (activeTab === 'CHECK_IN') {
      await publishCheckInEvent(topic);
      return;
    }

    await publishCheckOutMockEvent(topic);
  };

  // ============================================================
  // CHECK_IN thật: gọi POST /vehicle-checkin/sessions
  // ============================================================
  const publishCheckInEvent = async (topic: string) => {
    if (!customImageFile) {
      addLog('ERROR', topic, '[ERR] Cần chọn ảnh xe trước khi gửi sự kiện');
      return;
    }

    setIsPublishing(true);
    setMqttStatus('PUBLISHING');
    setCheckinResult(null);
    setCheckinError(null);

    addLog(
      'MQTT_PUB',
      topic,
      `[PUB] Thẻ RFID: ${selectedPreset.cardUid} | Ảnh xe đã sẵn sàng gửi AI service`
    );

    try {
      const response = await vehicleCheckinService.createSession({
        image: customImageFile,
        // Chưa có API tra cứu user theo thẻ RFID nên chưa map được cardUid -> userId thật.
      });
      setCheckinResult(response);
      addLog(
        'GATE_RESPONSE',
        topic,
        `[RESP] Hợp lệ -> MỞ BARRIER | Biển số nhận diện: ${response.entryPlate}`
      );
    } catch (err: unknown) {
      const message = resolveApiErrorMessage(err);
      setCheckinError(message);
      addLog('ERROR', topic, `[RESP] Từ chối -> BARRIER ĐÓNG | ${message}`);
    } finally {
      setIsPublishing(false);
      setMqttStatus('CONNECTED');
    }
  };

  // ============================================================
  // CHECK_OUT: vẫn là mock cục bộ (chưa có API checkout thật)
  // ============================================================
  const publishCheckOutMockEvent = async (topic: string) => {
    setIsPublishing(true);
    setMqttStatus('PUBLISHING');

    const payload = {
      gateId: 'GATE_OUT_01',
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

    addLog(
      'MQTT_PUB',
      topic,
      `[PUB] Thẻ RFID: ${payload.cardUid} | Biển số: ${payload.licensePlate} (${activeTab})`
    );

    try {
      const now = new Date();
      const pastCheckin = new Date(now.getTime() - 2 * 60 * 60 * 1000);

      const resultSession: CustomerSessionInfo = {
        cardUid: selectedPreset.cardUid,
        licensePlateCaptured: selectedPreset.plate,
        registeredPlate: selectedPreset.plate,
        customerName: selectedPreset.name,
        userRole: selectedPreset.role,
        diemUyTin: selectedPreset.point,
        checkinTime: pastCheckin.toLocaleTimeString('vi-VN') + ' - ' + pastCheckin.toLocaleDateString('vi-VN'),
        checkoutTime: now.toLocaleTimeString('vi-VN') + ' - ' + now.toLocaleDateString('vi-VN'),
        durationFormatted: '2 giờ 15 phút',
        feeAmount:
          selectedPreset.role === 'Sinh viên'
            ? 3000
            : selectedPreset.role === 'Giảng viên'
              ? 0
              : 10000,
        paymentStatus: selectedPreset.role === 'Giảng viên' ? 'Miễn phí' : 'Đã thanh toán',
        barrierAction: 'OPEN',
        plateMatched: true,
      };

      addLog(
        'GATE_RESPONSE',
        topic,
        `[RESP] (Mô phỏng) Hợp lệ -> MỞ BARRIER (MỜI RA) — chưa có API checkout thật`
      );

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
    customImageFile,
    setCustomImageFile,
    isPublishing,
    mqttStatus,
    currentResult,
    checkinResult,
    checkinError,
    eventLogs,
    selectPreset,
    scanCardAndPublish,
    clearLogs: () => setEventLogs([]),
  };
}
