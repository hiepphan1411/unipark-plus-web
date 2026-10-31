import { useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { clsx } from 'clsx';
import { Icon, Panel } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import {
  BACKGROUND_IMAGE_MAX_UPLOAD_MB,
  BACKGROUND_PRESETS,
  BACKGROUND_SWATCHES,
  type BackgroundKind,
} from '@shared/constants/background.constants';
import { BACKGROUND_DEFAULTS, useBackgroundStore } from '@shared/store/background.store';
import { compressImage } from '../libs/compress-image';
import { OptionGrid } from './OptionGrid';

const KINDS: { value: BackgroundKind; label: string; desc: string; icon: IconName }[] = [
  { value: 'default', label: 'Nền trơn', desc: 'Nền xám nhạt kiểu iOS, chế độ tối là nền đen.', icon: 'palette' },
  { value: 'color', label: 'Màu đơn sắc', desc: 'Một màu nền trơn, chọn sẵn hoặc tự pha.', icon: 'check' },
  { value: 'image', label: 'Hình ảnh', desc: 'Ảnh phong cảnh hoặc ảnh của bạn, khung chuyển sang kính mờ.', icon: 'image' },
];

// ============================================================
// Nền hệ thống - lưu trong trình duyệt của từng người, không ảnh hưởng người khác.
// Ảnh có sẵn là bộ ảnh nền trang chủ bên mobile (ngày cho Liquid Glass, đêm cho chế độ tối).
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
  const isPreset = BACKGROUND_PRESETS.some((p) => p.src === image);
  const isUploaded = !!image && !isPreset;
  const isDefault = kind === BACKGROUND_DEFAULTS.kind && image === BACKGROUND_DEFAULTS.image && dim === BACKGROUND_DEFAULTS.dim;

  return (
    <Panel
      title="Hình nền"
      aside={
        !isDefault && (
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-brand transition-colors hover:bg-brand-soft"
          >
            <Icon name="refresh" size={14} strokeWidth={2.2} />
            Về mặc định
          </button>
        )
      }
    >
      <div className="flex flex-col gap-5">
        <OptionGrid options={KINDS} value={kind} onChange={setKind} label="Kiểu nền" />

        {kind === 'color' && (
          <div className="flex flex-col gap-3">
            <span className="px-1 text-[13px] font-medium text-muted">Chọn màu</span>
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
                      'grid h-11 w-11 place-items-center rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] transition-transform duration-200 ease-spring hover:scale-110 active:scale-95',
                      active && 'outline-2 outline-offset-2 outline-brand',
                    )}
                  >
                    {active && <Icon name="check" size={17} strokeWidth={2.8} className="text-brand" />}
                  </button>
                );
              })}
              <label
                title="Tự chọn màu"
                style={isCustomColor ? { backgroundColor: color } : undefined}
                className={clsx(
                  'relative grid h-11 w-11 cursor-pointer place-items-center overflow-hidden rounded-full transition-transform duration-200 ease-spring hover:scale-110',
                  isCustomColor
                    ? 'shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] outline-2 outline-offset-2 outline-brand'
                    : 'bg-[conic-gradient(from_0deg,#ff3b30,#ff9500,#ffcc00,#34c759,#007aff,#5856d6,#af52de,#ff3b30)] text-white',
                )}
              >
                <Icon name={isCustomColor ? 'check' : 'plus'} size={17} strokeWidth={2.8} className={isCustomColor ? 'text-brand' : 'drop-shadow'} />
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  aria-label="Tự chọn màu nền"
                />
              </label>
            </div>
          </div>
        )}

        {kind === 'image' && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <span className="px-1 text-[13px] font-medium text-muted">Ảnh có sẵn</span>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6" role="radiogroup" aria-label="Ảnh nền có sẵn">
                {BACKGROUND_PRESETS.map((preset) => {
                  const active = preset.src === image;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setImage(preset.src)}
                      className="group flex flex-col gap-1.5 text-left"
                    >
                      <span
                        className={clsx(
                          'relative block aspect-[3/2] w-full overflow-hidden rounded-[14px] transition-[outline-color,transform] duration-200 ease-expo group-active:scale-[.97]',
                          active ? 'outline-2 outline-offset-2 outline-brand' : 'outline-2 outline-offset-2 outline-transparent',
                        )}
                      >
                        <img
                          src={preset.thumb}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 ease-expo group-hover:scale-105"
                        />
                        {active && (
                          <span className="absolute right-1.5 bottom-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand text-on-brand shadow">
                            <Icon name="check" size={12} strokeWidth={3} />
                          </span>
                        )}
                      </span>
                      <span className={clsx('truncate px-0.5 text-[12.5px]', active ? 'font-semibold text-main' : 'text-muted')}>
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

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
                  'flex min-h-[168px] flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed p-5 text-center',
                  'transition-colors duration-200 ease-expo disabled:cursor-wait disabled:opacity-60',
                  dragging ? 'border-brand bg-brand-soft' : isUploaded ? 'border-brand/50 bg-main/[0.035]' : 'border-faint bg-main/[0.035] hover:border-brand',
                )}
              >
                <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand">
                  <Icon name="upload" size={20} strokeWidth={2} />
                </span>
                <span className="text-[15px] font-semibold tracking-[-.01em] text-main">
                  {busy ? 'Đang xử lý ảnh...' : isUploaded ? 'Đổi ảnh của bạn' : 'Dùng ảnh của bạn'}
                </span>
                <span className="text-[13px] text-muted">Chọn hoặc kéo thả, JPG, PNG, WEBP, tối đa {BACKGROUND_IMAGE_MAX_UPLOAD_MB}MB</span>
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
                <div className="relative h-[168px] overflow-hidden rounded-[20px] bg-main/[0.035]">
                  {image ? (
                    <>
                      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${image}")` }} />
                      <div className="absolute inset-0 bg-page" style={{ opacity: dim / 100 }} />
                      <div className="glass absolute inset-x-3 top-3 rounded-[14px] px-3.5 py-2.5 text-[13px] font-semibold text-main">
                        Xem trước
                      </div>
                      <button
                        type="button"
                        onClick={() => setImage(null)}
                        title="Xoá ảnh nền"
                        aria-label="Xoá ảnh nền"
                        className="glass absolute right-3 bottom-3 grid h-9 w-9 place-items-center rounded-full text-danger transition-transform duration-200 ease-expo hover:scale-110"
                      >
                        <Icon name="trash" size={16} strokeWidth={2} />
                      </button>
                    </>
                  ) : (
                    <div className="grid h-full place-items-center text-[13px] text-muted">Chưa chọn ảnh nền</div>
                  )}
                </div>
                <label className={clsx('flex flex-col gap-2 px-1', !image && 'pointer-events-none opacity-50')}>
                  <span className="flex items-center justify-between text-[13px] font-medium text-muted">
                    Độ phủ màu nền
                    <span className="font-semibold text-main tabular-nums">{dim}%</span>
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
          </div>
        )}

        {error && (
          <p className="px-1 text-[13px] font-medium text-danger" role="alert">
            {error}
          </p>
        )}
      </div>
    </Panel>
  );
}
