import { useRef, useState } from 'react';
import { clsx } from 'clsx';
import { useCreateParkingSession } from '../libs/use-create-parking-session';
import { Input } from '@shared/ui/Input';
import { Button } from '@shared/ui/Button';
import { Icon, Panel } from '@shared/ui/layout';

// ============================================================
// ManualCheckinPage - map POST /vehicle-checkin/sessions
//
// Nghiệp vụ: khi luồng tự động (RFID + ALPR) thất bại quá 3 lần, nhân viên trực
// giám sát đối chiếu biển số thủ công qua ảnh xe và "Xác nhận cho vào từ xa"
// (xem .claude/script/unipark_plus_business.md).
//
// Tiêu đề trang do AppShell dựng, màn hình chỉ trả về phần thân.
// ============================================================
export function ManualCheckinPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [userId, setUserId] = useState('');

  const { createSession, result, isLoading, errorMessage, reset } = useCreateParkingSession();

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
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <p className="text-sm leading-relaxed text-muted">
        Dùng khi luồng tự động (RFID + nhận diện biển số) thất bại quá 3 lần. Tải lên ảnh xe chụp
        tại cổng, hệ thống sẽ gọi AI service đối chiếu biển số — chỉ tạo lượt gửi xe nếu độ tin cậy
        nhận diện đạt tối thiểu 80%.
      </p>

      <Panel>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Dropzone */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="form-label mb-0">Ảnh xe chụp tại cổng</span>
              {imagePreview && (
                <button
                  type="button"
                  id="manual-checkin-clear-image"
                  onClick={handleClearImage}
                  className="text-xs font-medium text-danger transition-opacity hover:opacity-75"
                >
                  Xoá ảnh
                </button>
              )}
            </div>

            <div
              className={clsx(
                'relative flex min-h-[180px] flex-col items-center justify-center overflow-hidden',
                'rounded-2xl border-2 border-dashed bg-accent p-6 text-center transition-colors duration-200',
                imagePreview ? 'border-brand' : 'border-subtle'
              )}
            >
              {imagePreview ? (
                <div className="flex w-full flex-col items-center gap-3">
                  <img
                    src={imagePreview}
                    alt="Ảnh xe đã chọn"
                    className="max-h-56 rounded-xl border border-subtle object-cover shadow-sm"
                  />
                  <label
                    htmlFor="manual-checkin-upload-input"
                    className="btn btn-secondary cursor-pointer text-xs"
                  >
                    Thay đổi ảnh khác
                  </label>
                </div>
              ) : (
                <label
                  htmlFor="manual-checkin-upload-input"
                  className="flex h-full w-full cursor-pointer flex-col items-center gap-2"
                >
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-soft text-brand">
                    <Icon name="scan" size={24} strokeWidth={1.8} />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-main">Chọn ảnh xe</span>
                    <span className="block text-xs text-muted">
                      JPG, PNG — chụp rõ vùng biển số
                    </span>
                  </span>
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

          {/* userId (tuỳ chọn) */}
          <Input
            id="manual-checkin-user-id"
            type="number"
            label="Mã người dùng (tuỳ chọn, nếu đã biết qua thẻ RFID)"
            placeholder="Vd: 12"
            min={1}
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />

          {/* Lỗi từ server */}
          {errorMessage && (
            <div
              className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
              role="alert"
            >
              <Icon name="bell" size={16} strokeWidth={2} className="mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Kết quả thành công */}
          {result && (
            <div className="flex flex-col gap-3 rounded-lg border border-success/20 bg-success/10 p-4 text-sm">
              <div className="flex items-center gap-2 text-success">
                <Icon name="check" size={16} strokeWidth={2.4} className="shrink-0" />
                <span className="font-semibold">Đã tạo lượt gửi xe #{result.id}</span>
              </div>
              <div className="flex items-center gap-2 text-body">
                <Icon name="scan" size={16} strokeWidth={1.8} className="shrink-0 text-muted" />
                <span>
                  Biển số nhận diện: <strong>{result.entryPlate}</strong>
                </span>
              </div>
              {result.entryImage && (
                <img
                  src={result.entryImage}
                  alt={`Biển số ${result.entryPlate}`}
                  className="max-h-64 self-start rounded-xl border border-subtle object-contain"
                />
              )}
            </div>
          )}

          <Button
            type="submit"
            id="manual-checkin-submit-btn"
            isLoading={isLoading}
            disabled={!imageFile || isLoading}
          >
            Xác nhận cho vào
          </Button>
        </form>
      </Panel>
    </div>
  );
}
