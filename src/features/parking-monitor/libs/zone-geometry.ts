import type { GridCell, Vec2, ZoneGrid } from '@shared/models/parking-monitor.model';

// ============================================================
// Hình học vùng giám sát phía web - để kéo 4 góc / đổi lưới là thấy lưới ô vẽ lại ngay trên ảnh,
// không phải chờ AI. Cùng công thức với core (grid.util.ts) và AI service (cv2.getPerspectiveTransform).
// ============================================================

export type Matrix3 = number[][];

/** Giải hệ 8 ẩn (DLT) cho homography biến 4 điểm src → 4 điểm dst. */
export function homographyFrom4(src: Vec2[], dst: Vec2[]): Matrix3 | null {
  const a: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    a.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  // Khử Gauss có chọn phần tử trội
  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
    if (Math.abs(a[pivot][col]) < 1e-12) return null;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = a[r][col] / a[col][col];
      for (let c = col; c < n; c++) a[r][c] -= f * a[col][c];
      b[r] -= f * b[col];
    }
  }
  const h = b.map((value, i) => value / a[i][i]);
  return [
    [h[0], h[1], h[2]],
    [h[3], h[4], h[5]],
    [h[6], h[7], 1],
  ];
}

export function applyHomography(m: Matrix3, [x, y]: Vec2): Vec2 {
  const w = m[2][0] * x + m[2][1] * y + m[2][2];
  return [(m[0][0] * x + m[0][1] * y + m[0][2]) / w, (m[1][0] * x + m[1][1] * y + m[1][2]) / w];
}

/** Ma trận đổi toạ độ sàn (cm) → toạ độ ảnh chuẩn hoá 0..1, theo thứ tự góc gần-trái, gần-phải, xa-phải, xa-trái. */
export function groundToImage(quad: Vec2[], lengthCm: number, depthCm: number): Matrix3 | null {
  if (quad.length !== 4 || lengthCm <= 0 || depthCm <= 0) return null;
  return homographyFrom4(
    [
      [0, 0],
      [lengthCm, 0],
      [lengthCm, depthCm],
      [0, depthCm],
    ],
    quad,
  );
}

export function buildCells(lengthCm: number, depthCm: number, grid: ZoneGrid): GridCell[] {
  const rowDepth = (depthCm - (grid.rows - 1) * grid.rowGapCm) / grid.rows;
  const cellWidth = lengthCm / grid.cols;
  const disabled = new Set(grid.disabledCells);
  const cells: GridCell[] = [];
  for (let row = 0; row < grid.rows; row++) {
    const y0 = row * (rowDepth + grid.rowGapCm);
    for (let col = 0; col < grid.cols; col++) {
      const x0 = col * cellWidth;
      const index = row * grid.cols + col;
      cells.push({
        index,
        row,
        col,
        polygon: [
          [x0, y0],
          [x0 + cellWidth, y0],
          [x0 + cellWidth, y0 + rowDepth],
          [x0, y0 + rowDepth],
        ],
        headingDeg: grid.rowHeadingsDeg[row] ?? 90,
        disabled: disabled.has(index),
      });
    }
  }
  return cells;
}

export function gridIsValid(grid: ZoneGrid, lengthCm: number, depthCm: number): boolean {
  return (
    grid.rows >= 1 &&
    grid.rows <= 6 &&
    grid.cols >= 1 &&
    grid.cols <= 40 &&
    grid.rowGapCm >= 0 &&
    lengthCm > 0 &&
    depthCm - (grid.rows - 1) * grid.rowGapCm > grid.rows
  );
}

/** Khung mặc định khi chưa hiệu chỉnh: hình thang giữa ảnh, mép gần camera ở dưới. */
export const DEFAULT_QUAD: Vec2[] = [
  [0.12, 0.9],
  [0.88, 0.9],
  [0.74, 0.3],
  [0.26, 0.3],
];

export const QUAD_LABELS = ['Gần - trái', 'Gần - phải', 'Xa - phải', 'Xa - trái'];
