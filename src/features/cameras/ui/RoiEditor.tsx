import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { RoiPoint } from '@shared/models/admin.model';

interface RoiEditorProps {
  imageUrl: string | null;
  points: RoiPoint[];
  onChange: (points: RoiPoint[]) => void;
  maxPoints?: number;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

// ============================================================
// RoiEditor - vẽ vùng ROI trên ảnh camera. Toạ độ lưu chuẩn hóa 0-1 theo khung ảnh nên
// không phụ thuộc độ phân giải camera. Bấm vào ảnh để thêm điểm, kéo điểm để chỉnh,
// chuột phải vào điểm để xóa
// ============================================================
export function RoiEditor({ imageUrl, points, onChange, maxPoints = 20 }: RoiEditorProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const toPoint = (e: PointerEvent): RoiPoint => {
    const rect = boxRef.current!.getBoundingClientRect();
    return [clamp((e.clientX - rect.left) / rect.width), clamp((e.clientY - rect.top) / rect.height)];
  };

  const handleAdd = (e: PointerEvent<HTMLDivElement>) => {
    if (dragIndex !== null || e.button !== 0 || points.length >= maxPoints) return;
    onChange([...points, toPoint(e)]);
  };

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragIndex === null) return;
    const next = [...points];
    next[dragIndex] = toPoint(e);
    onChange(next);
  };

  const polygon = points.map(([x, y]) => `${x * 100},${y * 100}`).join(' ');

  return (
    <div
      ref={boxRef}
      onPointerDown={handleAdd}
      onPointerMove={handleMove}
      onPointerUp={() => setDragIndex(null)}
      onPointerLeave={() => setDragIndex(null)}
      className="relative cursor-crosshair touch-none overflow-hidden rounded-[18px] bg-black select-none"
    >
      {imageUrl ? (
        <img src={imageUrl} alt="Ảnh camera" draggable={false} className="block h-auto w-full" />
      ) : (
        <div className="grid aspect-video place-items-center text-[13px] text-white/60">
          Chưa có ảnh camera - vẫn vẽ ROI được trên khung 16:9
        </div>
      )}

      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-label="Vùng ROI">
        {points.length >= 3 && (
          <polygon points={polygon} className="fill-brand/25 stroke-brand" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
        )}
        {points.length === 2 && (
          <polyline points={polygon} className="fill-none stroke-brand" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        )}
      </svg>

      {points.map(([x, y], index) => (
        <button
          key={index}
          type="button"
          aria-label={`Điểm ${index + 1}`}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
            setDragIndex(index);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            onChange(points.filter((_, i) => i !== index));
          }}
          // Vị trí tính theo toạ độ chuẩn hóa của từng điểm - giá trị động
          style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
          className="absolute grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-grab place-items-center rounded-full border-2 border-white bg-brand text-[9px] font-bold text-on-brand shadow-[0_2px_6px_rgb(0_0_0/0.35)] active:cursor-grabbing"
        >
          {index + 1}
        </button>
      ))}
    </div>
  );
}
