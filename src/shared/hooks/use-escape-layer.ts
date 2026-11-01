import { useEffect, useRef } from 'react';

const layers: symbol[] = [];

// Hộp thoại lồng nhau cùng nghe Esc trên document: chỉ lớp mở sau cùng mới phản ứng, nếu không một
// lần bấm đóng luôn cả hộp bên dưới và mất dữ liệu đang nhập. Handler đọc qua ref để re-render không
// đổi thứ tự trong ngăn xếp
export function useEscapeLayer(active: boolean, onEscape: () => void) {
  const handler = useRef(onEscape);
  useEffect(() => {
    handler.current = onEscape;
  });

  useEffect(() => {
    if (!active) return;
    const layer = Symbol('escape-layer');
    layers.push(layer);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && layers[layers.length - 1] === layer) handler.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      layers.splice(layers.indexOf(layer), 1);
    };
  }, [active]);
}
