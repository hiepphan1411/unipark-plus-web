import { useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { clsx } from 'clsx';
import { Icon, Panel } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import {
  BACKGROUND_IMAGE_MAX_UPLOAD_MB,
  BACKGROUND_SWATCHES,
  type BackgroundKind,
} from '@shared/constants/background.constants';
import { useBackgroundStore } from '@shared/store/background.store';
import { compressImage } from '../libs/compress-image';
import { OptionGrid } from './OptionGrid';

const KINDS: { value: BackgroundKind; label: string; desc: string; icon: IconName }[] = [
  { value: 'default', label: 'Mặc định', desc: 'Nền lưới chấm theo bảng màu đang dùng.', icon: 'palette' },
  { value: 'color', label: 'Màu đơn sắc', desc: 'Một màu nền trơn, chọn từ bảng có sẵn hoặc tự pha.', icon: 'check' },
  { value: 'image', label: 'Hình ảnh', desc: 'Tải ảnh từ máy lên làm nền, mọi khung chuyển sang kính mờ trong suốt.', icon: 'image' },
];

// ============================================================
// Nền hệ thống - lưu trong trình duyệt của từng người, không ảnh hưởng người khác
// ============================================================
export function BackgroundSettingsPanel() {
  const kind = useBackgroundStore((s) => s.kind);
  const color = useBackgroundStore((s) => s.color);
  const image = useBackgroundStore((s) => s.image);
  const dim = useBackgroundStore((s) => s.dim);
  const setKind = useBackgroundStore((s) => s.setKind);
  const setColor = useBackgroundStore((s) => s.setColor);
  const setImage = useBackgroundStore((s) => s.setImage);
  const setDim = useBackgroundStore((s) => s.setDim);
  const reset = useBackgroundStore((s) => s.reset);

  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP...).');
      return;
    }
    if (file.size > BACKGROUND_IMAGE_MAX_UPLOAD_MB * 1024 * 1024) {
      setError(`Ảnh quá lớn, tối đa ${BACKGROUND_IMAGE_MAX_UPLOAD_MB}MB.`);
      return;
    }
    setBusy(true);
    try {
      setImage(await compressImage(file));
    } catch {
      setError('Không xử lý được ảnh này, hãy thử ảnh khác.');
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files[0]);
  };

  const handleReset = () => {
    reset();
    setError(null);
  };

  const isCustomColor = !BACKGROUND_SWATCHES.some((s) => s.value.toLowerCase() === color.toLowerCase());

  return (
    <Panel
      title="Hình nền"
      icon="image"
      aside={
        kind !== 'default' && (
          <button
            type="button"
            onClick={handleReset}
            className="ml-auto flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-muted transition-colors hover:bg-accent hover:text-main"
          >
            <Icon name="refresh" size={13} strokeWidth={2} />
            Về mặc định
          </button>
        )
      }
    >
      <div className="flex flex-col gap-5">
        <OptionGrid options={KINDS} value={kind} onChange={setKind} label="Kiểu nền" />

        {kind === 'color' && (
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-semibold text-main">Chọn màu</span>
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Màu nền">
              {BACKGROUND_SWATCHES.map((swatch) => {
                const active = swatch.value.toLowerCase() === color.toLowerCase();
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    title={swatch.name}
                    onClick={() => setColor(swatch.value)}
                    // Swatch phải vẽ đúng màu mẫu, không theo theme - được phép dùng style inline
                    style={{ backgroundColor: swatch.value }}
                    className={clsx(
                      'grid h-10 w-10 place-items-center rounded-xl border shadow-card transition-transform duration-200 ease-expo hover:scale-110',
                      active ? 'border-brand ring-2 ring-brand/40' : 'border-strong',
                    )}
                  >
                    {active && <Icon name="check" size={16} strokeWidth={2.6} className="text-brand" />}
                  </button>
                );
              })}
              <label
                title="Tự chọn màu"
                style={isCustomColor ? { backgroundColor: color } : undefined}
                className={clsx(
                  'relative grid h-10 w-10 cursor-pointer place-items-center overflow-hidden rounded-xl border shadow-card transition-transform duration-200 ease-expo hover:scale-110',
                  isCustomColor ? 'border-brand ring-2 ring-brand/40' : 'border-dashed border-strong bg-surface text-muted',
                )}
              >
                <Icon
                  name={isCustomColor ? 'check' : 'plus'}
                  size={16}
                  strokeWidth={2.4}
                  className={isCustomColor ? 'text-brand' : undefined}
                />
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  aria-label="Tự chọn màu nền"
                />
              </label>
            </div>
            <p className="text-xs text-muted">Nên chọn tông sáng để chữ luôn dễ đọc.</p>
          </div>
        )}

        {kind === 'image' && (
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={clsx(
                'flex min-h-[168px] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center',
                'transition-colors duration-200 ease-expo disabled:cursor-wait disabled:opacity-60',
                dragging ? 'border-brand bg-brand-soft' : 'border-strong bg-accent hover:border-brand hover:bg-surface',
              )}
            >
              <span className="grid h-11 w-11 place-items-center rounded-full bg-surface text-brand shadow-card">
                <Icon name="upload" size={20} strokeWidth={1.9} />
              </span>
              <span className="text-sm font-semibold text-main">
                {busy ? 'Đang xử lý ảnh...' : image ? 'Đổi ảnh khác' : 'Chọn hoặc kéo thả ảnh vào đây'}
              </span>
              <span className="text-xs text-muted">JPG, PNG, WEBP · tối đa {BACKGROUND_IMAGE_MAX_UPLOAD_MB}MB</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            <div className="flex min-w-0 flex-col gap-3">
              <div className="relative h-[168px] overflow-hidden rounded-xl border border-subtle bg-accent">
                {image ? (
                  <>
                    <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${image}")` }} />
                    <div className="absolute inset-0 bg-page" style={{ opacity: dim / 100 }} />
                    <div className="absolute inset-x-3 top-3 rounded-lg border border-subtle bg-surface px-3 py-2 text-xs font-semibold text-main shadow-card">
                      Xem trước
                    </div>
                    <button
                      type="button"
                      onClick={() => setImage(null)}
                      title="Xoá ảnh nền"
                      aria-label="Xoá ảnh nền"
                      className="absolute right-3 bottom-3 grid h-8 w-8 place-items-center rounded-full bg-ink text-on-ink shadow-card transition-transform duration-200 ease-expo hover:scale-110"
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </>
                ) : (
                  <div className="grid h-full place-items-center text-xs text-muted">Chưa có ảnh nền</div>
                )}
              </div>
              <label className={clsx('flex flex-col gap-1.5', !image && 'pointer-events-none opacity-50')}>
                <span className="flex items-center justify-between text-xs font-semibold text-main">
                  Độ phủ màu nền
                  <span className="text-muted tabular-nums">{dim}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={5}
                  value={dim}
                  disabled={!image}
                  onChange={(e) => setDim(Number(e.target.value))}
                  className="w-full cursor-pointer accent-brand"
                />
              </label>
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs text-danger" role="alert">
            {error}
          </p>
        )}
      </div>
    </Panel>
  );
}
