import { useState } from 'react';
import type { DragEvent } from 'react';

export function useDragBoard<Item, Target>(onDrop: (item: Item, target: Target) => void) {
  const [dragging, setDragging] = useState<Item | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);

  const finish = () => {
    setDragging(null);
    setOverKey(null);
  };

  const source = (item: Item) => ({
    draggable: true,
    onDragStart: (e: DragEvent<HTMLElement>) => {
      e.dataTransfer.effectAllowed = 'move';
      // Firefox không bắt đầu kéo nếu dataTransfer rỗng
      e.dataTransfer.setData('text/plain', 'shift');
      setDragging(item);
    },
    onDragEnd: finish,
  });

  const target = (key: string, value: Target) => ({
    onDragOver: (e: DragEvent<HTMLElement>) => {
      if (dragging === null) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (overKey !== key) setOverKey(key);
    },
    // Đi qua phần tử con cũng bắn dragleave, chỉ tính khi thật sự ra khỏi ô
    onDragLeave: (e: DragEvent<HTMLElement>) => {
      if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
      setOverKey((current) => (current === key ? null : current));
    },
    onDrop: (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      if (dragging !== null) onDrop(dragging, value);
      finish();
    },
  });

  return { dragging, isOver: (key: string) => overKey === key, source, target };
}
