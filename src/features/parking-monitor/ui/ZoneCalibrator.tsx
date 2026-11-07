import { useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { clsx } from 'clsx';
import type { Vec2, ZoneGrid } from '@shared/models/parking-monitor.model';
import { applyHomography, buildCells, groundToImage, QUAD_LABELS } from '../libs/zone-geometry';

interface ZoneCalibratorProps {
  imageUrl: string | null;
  quad: Vec2[];
  onQuadChange: (quad: Vec2[]) => void;
  lengthCm: number;
  depthCm: number;
  grid: ZoneGrid;
  onToggleCell: (index: number) => void;
  /** Đoạn kiểm tra sai số (2 điểm chuẩn hoá) - null là không dùng */
  checkSegment: [Vec2, Vec2] | null;
  onCheckSegmentChange: (segment: [Vec2, Vec2]) => void;
}

type Handle = { kind: 'quad'; index: number } | { kind: 'check'; index: 0 | 1 };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const toSvg = ([x, y]: Vec2) => `${x * 100},${y * 100}`;

// ============================================================
// ZoneCalibrator - kéo 4 góc mặt sàn của vùng trên ảnh camera; lưới ô ảo + hướng chuẩn của xe
// được chiếu ngược lên ảnh bằng homography nên thấy ngay lưới có khớp chỗ đậu thật không.
// Bấm vào một ô để bật/tắt "ô cấm đậu".
// ============================================================
export function ZoneCalibrator({
  imageUrl,
  quad,
  onQuadChange,
  lengthCm,
  depthCm,
  grid,
  onToggleCell,
  checkSegment,
  onCheckSegmentChange,
}: ZoneCalibratorProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Handle | null>(null);

  const h = useMemo(() => groundToImage(quad, lengthCm, depthCm), [quad, lengthCm, depthCm]);
  const cells = useMemo(() => buildCells(lengthCm, depthCm, grid), [lengthCm, depthCm, grid]);

  const toPoint = (e: PointerEvent): Vec2 => {
    const rect = boxRef.current!.getBoundingClientRect();
    return [clamp((e.clientX - rect.left) / rect.width), clamp((e.clientY - rect.top) / rect.height)];
  };

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const p = toPoint(e);
    if (drag.kind === 'quad') {
      const next = [...quad];
      next[drag.index] = p;
      onQuadChange(next);
    } else if (checkSegment) {
      const next: [Vec2, Vec2] = [...checkSegment];
      next[drag.index] = p;
      onCheckSegmentChange(next);
    }
  };

  const startDrag = (handle: Handle) => (e: PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag(handle);
  };

  return (
    <div
      ref={boxRef}
      onPointerMove={handleMove}
      onPointerUp={() => setDrag(null)}
      onPointerLeave={() => setDrag(null)}
      className="relative touch-none overflow-hidden rounded-[18px] bg-black select-none"
    >
      {imageUrl ? (
        <img src={imageUrl} alt="Ảnh camera" draggable={false} className="block h-auto w-full" />
      ) : (
        <div className="grid aspect-[4/3] place-items-center px-6 text-center text-[13px] text-white/60">
          Chưa có ảnh camera - vẫn kéo được 4 góc, lưu xong bấm Xem trước để kiểm tra trên ảnh thật
        </div>
      )}

      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-label="Lưới ô ảo">
        {h &&
          cells.map((cell) => {
            const pts = cell.polygon.map((p) => applyHomography(h, p));
            const center: Vec2 = [(cell.polygon[0][0] + cell.polygon[2][0]) / 2, (cell.polygon[0][1] + cell.polygon[2][1]) / 2];
            const rad = (cell.headingDeg * Math.PI) / 180;
            // Vạch đứt giữa ô = hướng chuẩn của trục xe, dài 2/3 chiều sâu hàng
            const span = (cell.polygon[2][1] - cell.polygon[0][1]) * 0.32;
            const a = applyHomography(h, [center[0] - Math.cos(rad) * span, center[1] - Math.sin(rad) * span]);
            const b = applyHomography(h, [center[0] + Math.cos(rad) * span, center[1] + Math.sin(rad) * span]);
            return (
              <g key={cell.index}>
                <polygon
                  points={pts.map(toSvg).join(' ')}
                  onClick={() => onToggleCell(cell.index)}
                  className={clsx(
                    'cursor-pointer stroke-white/80 transition-[fill] duration-150',
                    cell.disabled ? 'fill-danger/45 hover:fill-danger/60' : 'fill-brand/12 hover:fill-brand/30',
                  )}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                >
                  <title>{`Hàng ${cell.row + 1}, ô ${cell.col + 1}${cell.disabled ? ' (cấm đậu)' : ''} - bấm để đổi`}</title>
                </polygon>
                <line
                  x1={a[0] * 100}
                  y1={a[1] * 100}
                  x2={b[0] * 100}
                  y2={b[1] * 100}
                  className="pointer-events-none stroke-white/70"
                  strokeWidth={1}
                  strokeDasharray="3 2"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            );
          })}
        <polygon points={quad.map(toSvg).join(' ')} className="pointer-events-none fill-none stroke-brand" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
        {/* Mép gần camera (góc 1-2) tô đậm để không đặt ngược chiều */}
        <line
          x1={quad[0][0] * 100}
          y1={quad[0][1] * 100}
          x2={quad[1][0] * 100}
          y2={quad[1][1] * 100}
          className="pointer-events-none stroke-warning"
          strokeWidth={4}
          vectorEffect="non-scaling-stroke"
        />
        {checkSegment && (
          <line
            x1={checkSegment[0][0] * 100}
            y1={checkSegment[0][1] * 100}
            x2={checkSegment[1][0] * 100}
            y2={checkSegment[1][1] * 100}
            className="pointer-events-none stroke-info"
            strokeWidth={2.5}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      {quad.map(([x, y], index) => (
        <button
          key={index}
          type="button"
          title={QUAD_LABELS[index]}
          aria-label={QUAD_LABELS[index]}
          onPointerDown={startDrag({ kind: 'quad', index })}
          // Vị trí theo toạ độ chuẩn hoá của từng góc - giá trị động
          style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
          className={clsx(
            'absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 cursor-grab place-items-center rounded-full border-2 border-white text-[12px] font-bold shadow-[0_2px_8px_rgb(0_0_0/0.4)] active:cursor-grabbing',
            index < 2 ? 'bg-warning text-white' : 'bg-brand text-on-brand',
          )}
        >
          {index + 1}
        </button>
      ))}
      {checkSegment?.map(([x, y], index) => (
        <button
          key={`check-${index}`}
          type="button"
          aria-label={`Đầu đoạn kiểm tra ${index === 0 ? 'A' : 'B'}`}
          onPointerDown={startDrag({ kind: 'check', index: index as 0 | 1 })}
          style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
          className="absolute grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-grab place-items-center rounded-full border-2 border-white bg-info text-[11px] font-bold text-white shadow-[0_2px_8px_rgb(0_0_0/0.4)]"
        >
          {index === 0 ? 'A' : 'B'}
        </button>
      ))}
      <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-2.5 py-1 text-[11.5px] font-medium text-white">
        Cạnh vàng (góc 1-2) là mép gần camera
      </span>
    </div>
  );
}
