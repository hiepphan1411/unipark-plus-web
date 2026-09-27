import { useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';

// ============================================================
// Chọn ảnh biển số (bấm hoặc kéo thả) + xem trước. Sau khi chạy, hiện kèm ảnh AI đã khoanh
// vùng biển số cạnh ảnh gốc để so.
// ============================================================
export function PlateImagePicker({
  file,
  onChange,
  annotatedImage,
  disabled,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
  annotatedImage?: string | null;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const pick = (candidate: File | undefined) => {
    if (candidate && candidate.type.startsWith('image/')) onChange(candidate);
  };

  const onDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setDragging(false);
    pick(event.dataTransfer.files[0]);
  };

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          pick(event.target.files?.[0]);
          event.target.value = '';
        }}
      />

      {preview ? (
        <div className={clsx('grid gap-3', annotatedImage && 'sm:grid-cols-2')}>
          <figure className="relative overflow-hidden rounded-xl border border-subtle bg-accent">
            <img src={preview} alt="Ảnh biển số đã chọn" className="h-[180px] w-full object-contain" />
            <figcaption className="flex items-center gap-2 border-t border-subtle bg-surface px-3 py-2 text-xs">
              <Icon name="image" size={14} className="shrink-0 text-muted" />
              <span className="min-w-0 flex-1 truncate text-body">{file?.name}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                className="font-semibold text-brand hover:underline disabled:opacity-50"
              >
                Đổi ảnh
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(null)}
                aria-label="Bỏ ảnh"
                className="text-muted hover:text-danger disabled:opacity-50"
              >
                <Icon name="close" size={14} />
              </button>
            </figcaption>
          </figure>
          {annotatedImage && (
            <figure className="overflow-hidden rounded-xl border border-brand/40 bg-accent">
              <img src={annotatedImage} alt="Ảnh AI đã nhận diện" className="h-[180px] w-full object-contain" />
              <figcaption className="flex items-center gap-2 border-t border-subtle bg-brand-soft px-3 py-2 text-xs font-semibold text-brand">
                <Icon name="scan" size={14} />
                AI đã khoanh vùng biển số
              </figcaption>
            </figure>
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={clsx(
            'flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center',
            'transition-colors duration-200 ease-expo disabled:opacity-50',
            dragging ? 'border-brand bg-brand-soft' : 'border-strong bg-accent hover:border-brand hover:bg-surface',
          )}
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-surface text-brand shadow-card">
            <Icon name="upload" size={20} />
          </span>
          <span className="text-sm font-semibold text-main">Chọn hoặc kéo thả ảnh biển số</span>
          <span className="text-xs text-muted">Ảnh chụp xe có thấy rõ biển - sẽ gửi sang AI nhận diện</span>
        </button>
      )}
    </div>
  );
}
