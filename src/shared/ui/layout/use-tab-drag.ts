import { useCallback, useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';

export interface TabDropTarget {
  id: string;
  side: 'before' | 'after';
}

interface UseTabDragOptions {
  /** Thứ tự đầy đủ của mọi tab - chỉ số truyền cho onReorder tính theo danh sách này */
  allIds: string[];
  /** Các tab đang hiện trên thanh (thanh nổi giấu bớt tab dư vào dropdown) */
  visibleIds: string[];
  getElement: (id: string) => HTMLElement | null;
  axis: 'x' | 'y';
  onReorder?: (fromIndex: number, toIndex: number) => void;
}

// ============================================================
// Kéo thả sắp xếp tab. Nghe dragover/drop trên cả document (không chỉ trên từng tab) nên
// thả ở đâu cũng được: con trỏ lố mép đầu -> về vị trí đầu, lố mép cuối -> về cuối.
// ============================================================
export function useTabDrag({ allIds, visibleIds, getElement, axis, onReorder }: UseTabDragOptions) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<TabDropTarget | null>(null);
  const latest = useRef({ allIds, visibleIds, getElement, onReorder, axis });
  latest.current = { allIds, visibleIds, getElement, onReorder, axis };

  const resolveTarget = useCallback((clientX: number, clientY: number): TabDropTarget | null => {
    const { visibleIds: ids, getElement: get, axis: dir } = latest.current;
    const pointer = dir === 'x' ? clientX : clientY;
    for (const id of ids) {
      const rect = get(id)?.getBoundingClientRect();
      if (!rect) continue;
      const mid = dir === 'x' ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
      if (pointer < mid) return { id, side: 'before' };
    }
    const last = ids[ids.length - 1];
    return last ? { id: last, side: 'after' } : null;
  }, []);

  useEffect(() => {
    if (!draggingId) return;

    const onDragOver = (e: globalThis.DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      setDropTarget(resolveTarget(e.clientX, e.clientY));
    };

    const onDrop = (e: globalThis.DragEvent) => {
      e.preventDefault();
      const target = resolveTarget(e.clientX, e.clientY);
      const { allIds: ids, onReorder: reorder } = latest.current;
      if (target && reorder) {
        const from = ids.indexOf(draggingId);
        let to = ids.indexOf(target.id) + (target.side === 'after' ? 1 : 0);
        if (from < to) to -= 1;
        if (from >= 0 && from !== to) reorder(from, to);
      }
      setDraggingId(null);
      setDropTarget(null);
    };

    document.addEventListener('dragover', onDragOver);
    document.addEventListener('drop', onDrop);
    return () => {
      document.removeEventListener('dragover', onDragOver);
      document.removeEventListener('drop', onDrop);
    };
  }, [draggingId, resolveTarget]);

  const dragProps = useCallback(
    (id: string) => ({
      draggable: true,
      onDragStart: (e: DragEvent<HTMLElement>) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
        setDraggingId(id);
      },
      onDragEnd: () => {
        setDraggingId(null);
        setDropTarget(null);
      },
    }),
    [],
  );

  // Không vẽ vạch chèn khi thả lại đúng chỗ cũ
  const isNoop =
    !!draggingId &&
    !!dropTarget &&
    (dropTarget.id === draggingId ||
      (() => {
        const from = allIds.indexOf(draggingId);
        const at = allIds.indexOf(dropTarget.id);
        return (dropTarget.side === 'after' && at === from - 1) || (dropTarget.side === 'before' && at === from + 1);
      })());

  return { draggingId, dropTarget: isNoop ? null : dropTarget, dragProps };
}
