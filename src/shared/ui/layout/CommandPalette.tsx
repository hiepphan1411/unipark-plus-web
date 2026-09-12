import { useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';

// ============================================================
// CommandPalette - overlay ⌘K. ↑/↓ chọn, Enter chạy, Esc đóng.
// ============================================================
export interface PaletteAction {
  label: string;
  icon: IconName;
  /** Nhãn phụ bên phải: "Màn hình" / "Hành động" */
  hint: string;
  /** id màn hình cần mở khi chạy hành động */
  target: string;
}

interface CommandPaletteProps {
  open: boolean;
  actions: PaletteAction[];
  onClose: () => void;
  onRun: (action: PaletteAction) => void;
}

export function CommandPalette({ open, actions, onClose, onRun }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);

  const results = useMemo(() => {
    const s = query.trim().toLowerCase();
    return s ? actions.filter((a) => a.label.toLowerCase().includes(s)) : actions;
  }, [query, actions]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setCursor(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCursor((c) => Math.min(c + 1, results.length - 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCursor((c) => Math.max(c - 1, 0));
      }
      if (e.key === 'Enter' && results[cursor]) {
        onRun(results[cursor]);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, results, cursor, onRun, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      role="presentation"
      className="fixed inset-0 z-60 flex animate-overlay-in justify-center bg-ink/30 px-5 pt-[14vh] backdrop-blur-[6px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Bảng lệnh"
        className="h-fit w-full max-w-[560px] animate-palette-in overflow-hidden rounded-[20px] bg-surface shadow-palette"
      >
        <div className="flex h-[62px] items-center gap-3 border-b border-subtle px-5">
          <Icon name="search" size={19} strokeWidth={1.9} className="shrink-0 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            placeholder="Đi tới màn hình hoặc chạy hành động…"
            className="min-w-0 flex-1 border-0 bg-transparent text-[15.5px] font-medium text-main outline-none placeholder:text-muted"
          />
          <span className="shrink-0 rounded-md border border-subtle px-[7px] py-1 text-[11px] font-bold text-muted">
            ESC
          </span>
        </div>

        <div className="max-h-[46vh] overflow-auto p-2.5">
          {results.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted">Không có kết quả nào.</p>
          )}
          {results.map((action, i) => (
            <button
              key={action.label}
              type="button"
              onMouseEnter={() => setCursor(i)}
              onClick={() => {
                onRun(action);
                onClose();
              }}
              className={clsx(
                'flex w-full items-center gap-[13px] rounded-xl px-3 py-3 text-left transition-colors duration-150',
                i === cursor ? 'bg-accent' : 'bg-transparent'
              )}
            >
              <Icon name={action.icon} size={18} strokeWidth={1.8} className="shrink-0 text-muted" />
              <span className="flex-1 text-[14.5px] font-semibold tracking-[-.01em] text-main">
                {action.label}
              </span>
              <span className="text-xs font-semibold text-muted">{action.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
