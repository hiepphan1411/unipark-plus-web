import { useState } from 'react';
import {
  LogIn,
  LogOut,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Radio,
  User,
  ShieldCheck,
  Clock,
  DollarSign,
  Terminal,
  Trash2,
  Check,
  ScanLine,
  ImageOff,
} from 'lucide-react';
import { useIotSimulator } from '../libs/use-iot-simulator';
import { APP_THEMES } from '@shared/constants/theme.constants';
import type { ThemeId } from '@shared/constants/theme.constants';
import { useThemeStore } from '@shared/store/theme.store';

// ============================================================
// IotSimulatorPage Component - Port 5174 Fixed Master Account
// ============================================================
export function IotSimulatorPage() {
  const {
    activeTab,
    setActiveTab,
    selectedPreset,
    customImage,
    setCustomImage,
    setCustomImageFile,
    isPublishing,
    currentResult,
    checkinResult,
    checkinError,
    eventLogs,
    scanCardAndPublish,
    clearLogs,
  } = useIotSimulator();

  const { themeId, setTheme } = useThemeStore();

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCustomImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearImage = () => {
    setCustomImage(null);
    setCustomImageFile(null);
  };

  return (
    <div
      className="min-h-screen flex flex-col font-sans"
      style={{ background: 'var(--color-bg-page)', color: 'var(--color-text-body)' }}
    >
      {/* ── TOP NAVBAR ── */}
      <header
        className="sticky top-0 z-30 px-6 py-3.5 flex items-center justify-between border-b"
        style={{
          background: 'var(--color-bg-card)',
          borderColor: 'var(--color-border-subtle)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-base tracking-tight" style={{ color: 'var(--color-text-main)' }}>
                IOT Publish Event
              </h1>
            </div>
            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              Mô phỏng sự kiện thiết bị IoT tại cổng kiểm soát xe
            </p>
          </div>
        </div>

        {/* Right Status & Theme */}
        <div className="flex items-center gap-3">
          {/* MQTT Connection Badge */}
          {/* <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{
              background:
                mqttStatus === 'PUBLISHING'
                  ? 'var(--color-warning-alpha)'
                  : 'var(--color-success-alpha)',
              color:
                mqttStatus === 'PUBLISHING'
                  ? 'var(--color-warning)'
                  : 'var(--color-success)',
              border: '1px solid currentColor',
            }}
          >
            <span>
              {mqttStatus === 'PUBLISHING'
                ? 'ĐANG GỬI MQTT...'
                : 'MQTT ONLINE (ws://localhost:9001)'}
            </span>
          </div> */}

          {/* Theme Picker */}
          <IotThemePicker activeTheme={themeId} onSelect={setTheme} />
        </div>
      </header>

      {/* ── MAIN CONTENT (2-COL LAYOUT) ── */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ============================================================ */}
        {/* LEFT COLUMN: SIMULATOR CONTROLS (7 Cols)                     */}
        {/* ============================================================ */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* TAB SELECTION (Check-in / Check-out) */}
          <div
            className="p-1.5 rounded-xl flex gap-2 border"
            style={{
              background: 'var(--color-bg-card)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            <button
              type="button"
              id="tab-check-in"
              onClick={() => setActiveTab('CHECK_IN')}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer"
              style={{
                background:
                  activeTab === 'CHECK_IN'
                    ? 'var(--color-primary)'
                    : 'transparent',
                color: activeTab === 'CHECK_IN' ? 'white' : 'var(--color-text-muted)',
                boxShadow:
                  activeTab === 'CHECK_IN'
                    ? '0 4px 12px var(--color-primary-alpha)'
                    : 'none',
              }}
            >
              <LogIn className="w-4 h-4" />
              1. VÀO CỔNG (Check-in)
            </button>

            <button
              type="button"
              id="tab-check-out"
              onClick={() => setActiveTab('CHECK_OUT')}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer"
              style={{
                background:
                  activeTab === 'CHECK_OUT'
                    ? 'var(--color-primary)'
                    : 'transparent',
                color: activeTab === 'CHECK_OUT' ? 'white' : 'var(--color-text-muted)',
                boxShadow:
                  activeTab === 'CHECK_OUT'
                    ? '0 4px 12px var(--color-primary-alpha)'
                    : 'none',
              }}
            >
              <LogOut className="w-4 h-4" />
              2. RA CỔNG (Check-out)
            </button>
          </div>

          {/* SIMULATOR INPUT PANEL */}
          <div
            className="p-6 rounded-2xl border shadow-sm flex flex-col gap-5"
            style={{
              background: 'var(--color-bg-card)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            {/* <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
                <h2 className="font-bold text-sm" style={{ color: 'var(--color-text-main)' }}>
                  Mô phỏng sự kiện {activeTab === 'CHECK_IN' ? 'Vào cổng' : 'Ra cổng'}
                </h2>
              </div>
              <span className="text-xs font-mono" style={{ color: 'var(--color-text-muted)' }}>
                {activeTab === 'CHECK_IN' ? 'GATE_IN_01' : 'GATE_OUT_01'}
              </span>
            </div> */}

            {/* Step 1: Image Upload Dropzone Only */}
            <div className="flex flex-col gap-2">
              <label className="form-label flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  Tải hình ảnh xe lên (Camera ALPR)
                </span>
                {customImage && (
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="text-xs text-red-500 hover:underline cursor-pointer"
                  >
                    Xóa ảnh
                  </button>
                )}
              </label>

              <div
                className="rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-6 relative overflow-hidden transition-all text-center"
                style={{
                  background: 'var(--color-bg-accent)',
                  borderColor: customImage ? 'var(--color-primary)' : 'var(--color-border-subtle)',
                  minHeight: '150px',
                }}
              >
                {customImage ? (
                  <div className="w-full flex flex-col items-center gap-3">
                    <img
                      src={customImage}
                      alt="Uploaded Vehicle"
                      className="max-h-44 rounded-xl object-cover shadow-sm border"
                      style={{ borderColor: 'var(--color-border-subtle)' }}
                    />
                    <label
                      htmlFor="upload-camera-img"
                      className="btn btn-secondary text-xs cursor-pointer"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      Thay đổi hình ảnh khác
                    </label>
                  </div>
                ) : (
                  <label
                    htmlFor="upload-camera-img"
                    className="flex flex-col items-center gap-2 cursor-pointer w-full h-full"
                  >
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center"
                      style={{ background: 'var(--color-primary-alpha)', color: 'var(--color-primary)' }}
                    >
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm" style={{ color: 'var(--color-text-main)' }}>
                        Nhấn để tải hình ảnh xe lên
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                        Hỗ trợ JPG, PNG, WEBP (ảnh xe thực tế tại cổng)
                      </p>
                    </div>
                  </label>
                )}

                <input
                  id="upload-camera-img"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </div>
            </div>

            {/* Default Master Account Display (Fixed) */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
                Tài khoản phương tiện mặc định:
              </span>
              <div
                className="p-3.5 rounded-xl border flex items-center justify-between"
                style={{
                  background: 'var(--color-primary-alpha)',
                  borderColor: 'var(--color-primary)',
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                    style={{ background: 'var(--color-primary)' }}
                  >
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                      Biển số: <strong className="font-mono">{selectedPreset.plate}</strong> | Thẻ RFID: <strong className="font-mono">{selectedPreset.cardUid}</strong>
                    </p>
                  </div>
                </div>
                <span className="badge badge-primary shrink-0">DEFAULT</span>
              </div>
            </div>

            {/* Big Action Button */}
            <button
              id="iot-scan-btn"
              type="button"
              onClick={scanCardAndPublish}
              disabled={isPublishing}
              className="btn btn-primary flex items-center justify-center gap-2 py-3.5 text-base font-bold shadow-lg rounded-xl transition-all cursor-pointer mt-1"
              style={{
                height: '48px',
                background: 'var(--color-primary)',
              }}
            >
              {isPublishing ? (
                <>
                  <span
                    className="w-5 h-5 rounded-full animate-spin border-2 border-white/30 border-t-white"
                  />
                  Đang xử lý sự kiện qua MQTT...
                </>
              ) : (
                <>
                  <Radio className="w-5 h-5" />
                  GỬI SỰ KIỆN {activeTab === 'CHECK_IN' ? 'VÀO CỔNG' : 'RA CỔNG'}
                </>
              )}
            </button>
          </div>

          {/* MQTT TERMINAL EVENT LOG CONSOLE */}
          <div
            className="p-4 rounded-2xl border flex flex-col gap-3"
            style={{
              background: '#090d16',
              borderColor: '#1e293b',
              color: '#e2e8f0',
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-mono font-bold text-slate-300">
                  MQTT Event Log Console
                </span>
              </div>
              <button
                type="button"
                onClick={clearLogs}
                className="text-xs text-slate-400 hover:text-red-400 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa log
              </button>
            </div>

            <div className="h-36 overflow-y-auto font-mono text-xs space-y-1.5 pr-2">
              {eventLogs.length === 0 ? (
                <p className="text-slate-600 italic">Chưa có sự kiện nào. Hãy nhấn nút để gửi sự kiện.</p>
              ) : (
                eventLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-slate-500 shrink-0">[{log.timestamp}]</span>
                    <span
                      className={`font-bold shrink-0 px-1 rounded text-[10px] ${log.type === 'MQTT_PUB'
                        ? 'bg-blue-950 text-blue-400 border border-blue-800'
                        : log.type === 'GATE_RESPONSE'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-red-950 text-red-400 border border-red-800'
                        }`}
                    >
                      {log.type}
                    </span>
                    <span className="text-slate-300 break-all">{log.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* RIGHT COLUMN: REAL-TIME CUSTOMER & VEHICLE PANEL (5 Cols)    */}
        {/* ============================================================ */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div
            className="p-6 rounded-2xl border shadow-sm flex flex-col gap-5 sticky top-20"
            style={{
              background: 'var(--color-bg-card)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-sm" style={{ color: 'var(--color-text-main)' }}>
                  Thông tin khách hàng & Trạng thái Barrier
                </h2>
              </div>
            </div>

            {activeTab === 'CHECK_IN' ? (
              checkinResult ? (
                <div className="flex flex-col gap-4 animate-fade-in-up">
                  {/* BARRIER STATUS - thành công */}
                  <div
                    className="p-3.5 rounded-xl font-bold text-base flex items-center justify-center gap-2 border"
                    style={{
                      background: 'var(--color-success-alpha)',
                      borderColor: 'var(--color-success)',
                      color: 'var(--color-success)',
                    }}
                  >
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>BARRIER: ĐANG MỞ</span>
                  </div>

                  {/* Ảnh input vs ảnh AI trả về */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
                        Ảnh đã tải lên
                      </span>
                      {customImage && (
                        <img
                          src={customImage}
                          alt="Ảnh xe đã tải lên"
                          className="w-full h-32 object-cover rounded-lg border"
                          style={{ borderColor: 'var(--color-border-subtle)' }}
                        />
                      )}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
                        Ảnh AI xử lý
                      </span>
                      {checkinResult.entryImage && (
                        <img
                          src={checkinResult.entryImage}
                          alt="Ảnh AI đã khoanh vùng biển số"
                          className="w-full h-32 object-cover rounded-lg border"
                          style={{ borderColor: 'var(--color-primary)' }}
                        />
                      )}
                    </div>
                  </div>

                  {/* LICENSE PLATE DETAILS - biển số thật do AI trả về */}
                  <div
                    className="p-3.5 rounded-xl border space-y-1.5"
                    style={{
                      background: 'var(--color-bg-card)',
                      borderColor: 'var(--color-border-subtle)',
                    }}
                  >
                    <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      <ScanLine className="w-3.5 h-3.5" /> Biển số nhận diện (AI):
                    </p>

                    <div className="p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-center">
                      <p className="font-mono font-black text-lg text-emerald-600">
                        {checkinResult.entryPlate}
                      </p>
                    </div>
                  </div>

                  {/* SESSION INFO */}
                  <div className="space-y-2 text-xs border-t pt-3" style={{ borderColor: 'var(--color-border-subtle)' }}>
                    <div className="flex justify-between items-center py-0.5">
                      <span className="flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
                        <Clock className="w-3.5 h-3.5" /> Thời gian vào:
                      </span>
                      <span className="font-medium font-mono">
                        {new Date(checkinResult.entryTime).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-0.5">
                      <span style={{ color: 'var(--color-text-muted)' }}>Mã lượt gửi xe:</span>
                      <span className="font-bold font-mono">#{checkinResult.id}</span>
                    </div>
                  </div>
                </div>
              ) : checkinError ? (
                <div className="flex flex-col gap-4 animate-fade-in-up">
                  {/* BARRIER STATUS - thất bại */}
                  <div
                    className="p-3.5 rounded-xl font-bold text-base flex items-center justify-center gap-2 border"
                    style={{
                      background: 'var(--color-danger-alpha)',
                      borderColor: 'var(--color-danger)',
                      color: 'var(--color-danger)',
                    }}
                  >
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <span>BARRIER: ĐANG ĐÓNG</span>
                  </div>

                  {customImage && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
                        Ảnh đã tải lên
                      </span>
                      <img
                        src={customImage}
                        alt="Ảnh xe đã tải lên"
                        className="w-full h-40 object-cover rounded-lg border"
                        style={{ borderColor: 'var(--color-border-subtle)' }}
                      />
                    </div>
                  )}

                  <div
                    className="flex items-start gap-2.5 p-3 rounded-lg text-sm"
                    style={{
                      background: 'var(--color-danger-alpha)',
                      border: '1px solid rgba(239,68,68,0.2)',
                      color: 'var(--color-danger)',
                    }}
                    role="alert"
                  >
                    <ImageOff className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{checkinError}</span>
                  </div>
                </div>
              ) : (
                <EmptyWaitingState text={'Nhấn nút "GỬI SỰ KIỆN" ở cột bên trái để gọi API tạo lượt gửi xe thật.'} />
              )
            ) : currentResult ? (
              <div className="flex flex-col gap-4 animate-fade-in-up">
                {/* BARRIER STATUS HEADER - Simple "ĐANG MỞ" or "ĐANG ĐÓNG" */}
                <div
                  className="p-3.5 rounded-xl font-bold text-base flex items-center justify-center gap-2 border"
                  style={{
                    background:
                      currentResult.barrierAction === 'OPEN'
                        ? 'var(--color-success-alpha)'
                        : 'var(--color-danger-alpha)',
                    borderColor:
                      currentResult.barrierAction === 'OPEN'
                        ? 'var(--color-success)'
                        : 'var(--color-danger)',
                    color:
                      currentResult.barrierAction === 'OPEN'
                        ? 'var(--color-success)'
                        : 'var(--color-danger)',
                  }}
                >
                  {currentResult.barrierAction === 'OPEN' ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>BARRIER: ĐANG MỞ</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-5 h-5 shrink-0" />
                      <span>BARRIER: ĐANG ĐÓNG</span>
                    </>
                  )}
                </div>

                {/* CUSTOMER CARD */}
                <div
                  className="p-4 rounded-xl border flex items-center gap-4"
                  style={{
                    background: 'var(--color-bg-accent)',
                    borderColor: 'var(--color-border-subtle)',
                  }}
                >
                  <div
                    className="w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 font-bold text-lg text-white"
                    style={{ background: 'var(--color-primary)' }}
                  >
                    <User className="w-6 h-6" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-base truncate" style={{ color: 'var(--color-text-main)' }}>
                        {currentResult.customerName}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                      <span className="flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Thẻ: <strong className="font-mono text-body">{currentResult.cardUid}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        {currentResult.diemUyTin} điểm uy tín
                      </span>
                    </div>
                  </div>
                </div>

                {/* LICENSE PLATE DETAILS */}
                <div
                  className="p-3.5 rounded-xl border space-y-1.5"
                  style={{
                    background: 'var(--color-bg-card)',
                    borderColor: 'var(--color-border-subtle)',
                  }}
                >
                  <p className="text-xs font-semibold" style={{ color: 'var(--color-text-muted)' }}>
                    Biển số phương tiện:
                  </p>

                  <div className="p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-center">
                    <p className="font-mono font-black text-lg text-emerald-600">
                      {currentResult.licensePlateCaptured}
                    </p>
                  </div>
                </div>

                {/* TIMING & FEE DETAILS */}
                <div className="space-y-2 text-xs border-t pt-3" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  <div className="flex justify-between items-center py-0.5">
                    <span className="flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      <Clock className="w-3.5 h-3.5" /> Thời gian vào:
                    </span>
                    <span className="font-medium font-mono">{currentResult.checkinTime}</span>
                  </div>

                  {currentResult.checkoutTime && (
                    <div className="flex justify-between items-center py-0.5">
                      <span className="flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
                        <Clock className="w-3.5 h-3.5 text-amber-500" /> Thời gian ra:
                      </span>
                      <span className="font-medium font-mono">{currentResult.checkoutTime}</span>
                    </div>
                  )}

                  {currentResult.durationFormatted && (
                    <div className="flex justify-between items-center py-0.5">
                      <span style={{ color: 'var(--color-text-muted)' }}>Thời lượng đỗ:</span>
                      <span className="font-bold">{currentResult.durationFormatted}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center py-2 border-t font-semibold text-sm" style={{ borderColor: 'var(--color-border-subtle)' }}>
                    <span className="flex items-center gap-1.5" style={{ color: 'var(--color-text-main)' }}>
                      <DollarSign className="w-4 h-4 text-emerald-600" /> Phí gửi xe:
                    </span>
                    <span className="text-emerald-600 font-bold font-mono text-base">
                      {currentResult.feeAmount === 0
                        ? '0 VNĐ (Miễn phí)'
                        : `${currentResult.feeAmount.toLocaleString('vi-VN')} VNĐ`}
                    </span>
                  </div>
                </div>

                <p className="text-xs italic text-center" style={{ color: 'var(--color-text-muted)' }}>
                  Mô phỏng — chưa có API checkout thật
                </p>
              </div>
            ) : (
              <EmptyWaitingState text={'Nhấn nút "GỬI SỰ KIỆN" ở cột bên trái để xem dữ liệu khách hàng hiển thị tại đây.'} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

// ============================================================
// Empty Waiting State Sub-component
// ============================================================
function EmptyWaitingState({ text }: { text: string }) {
  return (
    <div className="py-16 text-center flex flex-col items-center gap-3">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center opacity-40"
        style={{ background: 'var(--color-bg-accent)' }}
      >
        <User className="w-8 h-8" />
      </div>
      <p className="font-semibold text-sm" style={{ color: 'var(--color-text-main)' }}>
        Sẵn sàng chờ sự kiện IoT
      </p>
      <p className="text-xs max-w-xs" style={{ color: 'var(--color-text-muted)' }}>
        {text}
      </p>
    </div>
  );
}

// ============================================================
// Theme Picker Sub-component
// ============================================================
function IotThemePicker({
  activeTheme,
  onSelect,
}: {
  activeTheme: ThemeId;
  onSelect: (id: ThemeId) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = APP_THEMES.find((t) => t.id === activeTheme)!;

  return (
    <div className="relative">
      <button
        type="button"
        id="iot-theme-picker"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer"
        style={{
          background: 'var(--color-bg-accent)',
          borderColor: 'var(--color-border-subtle)',
          color: 'var(--color-text-body)',
        }}
      >
        <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: current.primary }} />
        <span>{current.name}</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div
            className="absolute right-0 top-full mt-1.5 z-20 w-52 rounded-xl overflow-hidden shadow-xl border p-1.5"
            style={{
              background: 'var(--color-bg-card)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            {APP_THEMES.map((theme) => {
              const isActive = theme.id === activeTheme;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => {
                    onSelect(theme.id);
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-all cursor-pointer"
                  style={{
                    background: isActive ? 'var(--color-primary-alpha)' : 'transparent',
                    color: isActive ? 'var(--color-primary)' : 'var(--color-text-body)',
                  }}
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center"
                    style={{ background: theme.primary }}
                  >
                    {isActive && <Check className="w-2.5 h-2.5 text-white" />}
                  </span>
                  <span>{theme.name}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
