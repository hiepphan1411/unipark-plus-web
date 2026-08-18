import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  UploadCloud,
  Leaf,
  CheckCircle2,
  AlertTriangle,
  ScanLine,
} from 'lucide-react';
import { useCreateParkingSession } from '../libs/use-create-parking-session';
import { Input } from '@shared/ui/Input';
import { Button } from '@shared/ui/Button';
import { ROUTES } from '@shared/constants/api.constants';

// ============================================================
// ManualCheckinPage - map POST /vehicle-checkin/sessions
//
// Nghiệp vụ: khi luồng tự động (RFID + ALPR) thất bại quá 3 lần,
// Nhân viên trực giám sát đối chiếu biển số thủ công qua ảnh xe
// và "Xác nhận cho vào từ xa" (xem .claude/script/unipark_plus_business.md).
// ============================================================
export function ManualCheckinPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [userId, setUserId] = useState('');

  const { createSession, result, isLoading, errorMessage, reset } =
    useCreateParkingSession();

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageFile(file);
    reset();

    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile) return;

    const parsedUserId = userId.trim() ? Number(userId) : undefined;
    createSession({ image: imageFile, userId: parsedUserId });
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg-page)' }}>
      {/* Header */}
      <header
        className="sticky top-0 z-30"
        style={{
          background: 'var(--color-bg-card)',
          borderBottom: '1px solid var(--color-border-subtle)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div className="max-w-3xl mx-auto px-6 py-3.5 flex items-center gap-3">
          <Link
            to={ROUTES.DASHBOARD}
            id="manual-checkin-back-link"
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-all shrink-0"
            style={{ color: 'var(--color-text-muted)' }}
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'var(--color-primary)' }}
            >
              <Leaf className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
            <span className="font-bold text-base" style={{ color: 'var(--color-text-main)' }}>
              Xác nhận cho vào bãi thủ công
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-6">
        <p className="text-sm mb-5" style={{ color: 'var(--color-text-muted)' }}>
          Dùng khi luồng tự động (RFID + nhận diện biển số) thất bại quá 3 lần. Tải lên ảnh xe
          chụp tại cổng, hệ thống sẽ gọi AI service đối chiếu biển số — chỉ tạo lượt gửi xe nếu độ
          tin cậy nhận diện đạt tối thiểu 80%.
        </p>

        <form
          onSubmit={handleSubmit}
          className="p-5 flex flex-col gap-5"
          style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border-subtle)',
            borderRadius: '16px',
          }}
        >
          {/* Dropzone */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="form-label" style={{ marginBottom: 0 }}>
                Ảnh xe chụp tại cổng
              </span>
              {imagePreview && (
                <button
                  type="button"
                  id="manual-checkin-clear-image"
                  onClick={handleClearImage}
                  className="text-xs font-medium transition-opacity hover:opacity-75"
                  style={{ color: 'var(--color-danger)' }}
                >
                  Xoá ảnh
                </button>
              )}
            </div>

            <div
              className="rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-6 relative overflow-hidden transition-all text-center"
              style={{
                background: 'var(--color-bg-accent)',
                borderColor: imagePreview ? 'var(--color-primary)' : 'var(--color-border-subtle)',
                minHeight: '180px',
              }}
            >
              {imagePreview ? (
                <div className="w-full flex flex-col items-center gap-3">
                  <img
                    src={imagePreview}
                    alt="Ảnh xe đã chọn"
                    className="max-h-56 rounded-xl object-cover shadow-sm border"
                    style={{ borderColor: 'var(--color-border-subtle)' }}
                  />
                  <label
                    htmlFor="manual-checkin-upload-input"
                    className="btn btn-secondary text-xs cursor-pointer"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    Thay đổi ảnh khác
                  </label>
                </div>
              ) : (
                <label
                  htmlFor="manual-checkin-upload-input"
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
                      Chọn ảnh xe
                    </p>
                    <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                      JPG, PNG — chụp rõ vùng biển số
                    </p>
                  </div>
                </label>
              )}

              <input
                ref={fileInputRef}
                id="manual-checkin-upload-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </div>
          </div>

          {/* userId (optional) */}
          <Input
            id="manual-checkin-user-id"
            type="number"
            label="Mã người dùng (tuỳ chọn, nếu đã biết qua thẻ RFID)"
            placeholder="Vd: 12"
            min={1}
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />

          {/* Server error */}
          {errorMessage && (
            <div
              className="flex items-start gap-2.5 p-3 rounded-lg text-sm"
              style={{
                background: 'var(--color-danger-alpha)',
                border: '1px solid rgba(239,68,68,0.2)',
                color: 'var(--color-danger)',
              }}
              role="alert"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Success result */}
          {result && (
            <div
              className="flex flex-col gap-3 p-4 rounded-lg text-sm"
              style={{
                background: 'rgba(16,185,129,0.08)',
                border: '1px solid rgba(16,185,129,0.2)',
              }}
            >
              <div className="flex items-center gap-2" style={{ color: '#10b981' }}>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="font-semibold">Đã tạo lượt gửi xe #{result.id}</span>
              </div>
              <div className="flex items-center gap-2" style={{ color: 'var(--color-text-body)' }}>
                <ScanLine className="w-4 h-4 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
                <span>
                  Biển số nhận diện: <strong>{result.entryPlate}</strong>
                </span>
              </div>
              {result.entryImage && (
                <img
                  src={result.entryImage}
                  alt={`Biển số ${result.entryPlate}`}
                  className="max-h-64 rounded-xl object-contain border self-start"
                  style={{ borderColor: 'var(--color-border-subtle)' }}
                />
              )}
            </div>
          )}

          <Button
            type="submit"
            id="manual-checkin-submit-btn"
            isLoading={isLoading}
            disabled={!imageFile || isLoading}
            leftIcon={!isLoading ? <CheckCircle2 className="w-4 h-4" /> : undefined}
          >
            Xác nhận cho vào
          </Button>
        </form>
      </main>
    </div>
  );
}
