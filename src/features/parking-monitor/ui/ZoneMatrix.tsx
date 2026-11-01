import { clsx } from 'clsx';
import type { ZoneSnapshot } from '@shared/models/parking-monitor.model';
import { CELL_STYLE } from '../libs/parking-monitor.labels';

interface ZoneMatrixProps {
  snapshot: ZoneSnapshot;
  onCellClick?: (violationId: string) => void;
}

// ============================================================
// ZoneMatrix - ma trận ô (hàng × ô) của 1 vùng. Hàng xa camera ở trên, hàng gần camera ở dưới
// cho khớp với ảnh camera đặt phía sau hàng đậu.
// ============================================================
export function ZoneMatrix({ snapshot, onCellClick }: ZoneMatrixProps) {
  const rows = Array.from({ length: snapshot.rows }, (_, r) => snapshot.rows - 1 - r);
  return (
    <div className="flex flex-col gap-1.5 overflow-x-auto pb-1">
      {rows.map((row) => (
        <div key={row} className="flex items-stretch gap-1.5">
          <span className="w-12 shrink-0 self-center text-[12px] font-medium text-muted">Hàng {row + 1}</span>
          <div
            className="grid min-w-0 flex-1 gap-1"
            // Số cột thay đổi theo cấu hình vùng - giá trị động
            style={{ gridTemplateColumns: `repeat(${snapshot.cols}, minmax(26px, 1fr))` }}
          >
            {snapshot.cells
              .filter((cell) => cell.row === row)
              .map((cell) => {
                const style = CELL_STYLE[cell.state];
                const clickable = !!cell.violationId && !!onCellClick;
                return (
                  <button
                    key={cell.index}
                    type="button"
                    disabled={!clickable}
                    title={`Hàng ${cell.row + 1}, ô ${cell.col + 1}: ${style.label}${cell.dTheta !== null ? `, lệch ${Math.round(cell.dTheta)}°` : ''}`}
                    onClick={() => cell.violationId && onCellClick?.(cell.violationId)}
                    className={clsx(
                      'flex h-11 flex-col items-center justify-center rounded-[10px] text-[11px] leading-tight font-semibold tabular-nums',
                      'transition-transform duration-200 ease-expo',
                      style.className,
                      clickable ? 'cursor-pointer hover:scale-[1.06]' : 'cursor-default',
                    )}
                  >
                    <span>{cell.col + 1}</span>
                    {cell.dTheta !== null && cell.state !== 'EMPTY' && <span className="text-[10px] opacity-80">{Math.round(cell.dTheta)}°</span>}
                  </button>
                );
              })}
          </div>
        </div>
      ))}
      <div className="flex items-center gap-1.5 pl-12">
        <span className="h-px flex-1 bg-subtle" />
        <span className="text-[11.5px] text-muted">Phía camera</span>
        <span className="h-px flex-1 bg-subtle" />
      </div>
    </div>
  );
}

export function CellLegend() {
  const shown = ['EMPTY', 'OK', 'TRACKING', 'WARNED', 'PENDING_REVIEW', 'PENALIZED', 'DISABLED'] as const;
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
      {shown.map((state) => (
        <span key={state} className="flex items-center gap-1.5 text-[12.5px] text-muted">
          <span className={clsx('h-3 w-3 rounded-[4px]', CELL_STYLE[state].className)} />
          {CELL_STYLE[state].label}
        </span>
      ))}
    </div>
  );
}
