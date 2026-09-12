// ============================================================
// Định danh thiết bị (browser) cho cơ chế "thiết bị tin cậy".
// Backend yêu cầu deviceFingerprint CỐ ĐỊNH theo máy/browser -
// sinh mới mỗi lần đăng nhập sẽ khiến lần nào cũng bị hỏi OTP.
// Dùng localStorage để lưu vĩnh viễn trong trình duyệt.
// ============================================================

const DEVICE_FINGERPRINT_KEY = 'unipark_device_fingerprint';

let cachedFingerprint: string | null = null;

/** UUID v4 đơn giản, không cần thư viện ngoài. */
function generateUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

/** Đọc (hoặc sinh lần đầu) fingerprint của browser, lưu vào localStorage. */
export function getDeviceFingerprint(): string {
  if (cachedFingerprint) return cachedFingerprint;

  try {
    const saved = localStorage.getItem(DEVICE_FINGERPRINT_KEY);
    if (saved) {
      cachedFingerprint = saved;
      return saved;
    }
  } catch {
    // localStorage không khả dụng (private mode cực đoan) → vẫn sinh UUID nhưng không cache
  }

  const fingerprint = generateUuid();
  cachedFingerprint = fingerprint;

  try {
    localStorage.setItem(DEVICE_FINGERPRINT_KEY, fingerprint);
  } catch {
    // ignore
  }

  return fingerprint;
}

/** Tên trình duyệt / thiết bị hiển thị trong danh sách "thiết bị tin cậy". */
export function getDeviceName(): string {
  if (typeof navigator === 'undefined') return 'UniPark+ Web';

  const ua = navigator.userAgent;
  if (/Edg\//i.test(ua)) return 'UniPark+ trên Microsoft Edge';
  if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) return 'UniPark+ trên Chrome';
  if (/Firefox\//i.test(ua)) return 'UniPark+ trên Firefox';
  if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) return 'UniPark+ trên Safari';
  return 'UniPark+ Web';
}

/** Gói sẵn 2 trường thiết bị mà các endpoint xác thực đều cần. */
export function getDeviceInfo(): { deviceFingerprint: string; deviceName: string } {
  return {
    deviceFingerprint: getDeviceFingerprint(),
    deviceName: getDeviceName(),
  };
}
