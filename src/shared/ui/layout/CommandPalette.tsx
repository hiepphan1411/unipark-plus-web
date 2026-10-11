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
      className="backdrop fixed inset-0 z-60 flex animate-overlay-in justify-center px-5 pt-[14vh]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Bảng lệnh"
        className="glass-strong h-fit w-full max-w-[580px] animate-palette-in overflow-hidden rounded-[26px]"
      >
        <div className="flex h-16 items-center gap-3 border-b border-main/10 px-5">
          <Icon name="search" size={20} strokeWidth={2} className="shrink-0 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            placeholder="Đi tới màn hình hoặc chạy hành động…"
            className="min-w-0 flex-1 border-0 bg-transparent text-[17px] tracking-[-.015em] text-main outline-none placeholder:text-muted"
          />
          <kbd className="shrink-0 rounded-[7px] bg-accent px-2 py-1 font-sans text-[11.5px] font-semibold text-muted">
            Esc
          </kbd>
        </div>

        <div className="max-h-[46vh] overflow-auto p-2">
          {results.length === 0 && (
            <p className="px-3 py-8 text-center text-[15px] text-muted">Không có kết quả nào.</p>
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
                'flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors duration-150',
                i === cursor ? 'bg-brand text-on-brand' : 'bg-transparent text-main'
              )}
            >
              <Icon
                name={action.icon}
                size={19}
                strokeWidth={1.9}
                className={clsx('shrink-0', i !== cursor && 'text-brand')}
              />
              <span className="flex-1 text-[15px] font-medium tracking-[-.012em]">{action.label}</span>
              <span className={clsx('text-[12.5px] font-medium', i === cursor ? 'opacity-80' : 'text-muted')}>
                {action.hint}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
