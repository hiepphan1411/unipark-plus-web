import { Children, Fragment, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Icon } from '../layout/Icon';

interface SelectOption {
  value: string;
  label: ReactNode;
  text: string;
  disabled: boolean;
}

/** Giữ dáng `e.target.value` như <select> gốc để các màn cũ chỉ đổi component, không đổi handler */
export interface SelectChangeEvent {
  target: { value: string };
  currentTarget: { value: string };
}

interface SelectProps {
  value?: string | number;
  onChange?: (e: SelectChangeEvent) => void;
  /** Khai báo lựa chọn bằng <option> như select gốc */
  children: ReactNode;
  id?: string;
  className?: string;
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  'aria-label'?: string;
}

type OptionElement = ReactElement<{ value?: string | number; disabled?: boolean; children?: ReactNode }>;

function nodeText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
  return '';
}

// Duyệt cả mảng/Fragment lồng nhau vì các màn hay sinh <option> bằng .map() hoặc điều kiện &&
function collectOptions(children: ReactNode, out: SelectOption[] = []): SelectOption[] {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === Fragment) {
      collectOptions((child as ReactElement<{ children?: ReactNode }>).props.children, out);
      return;
    }
    if (child.type !== 'option') return;
    const { value, disabled, children: label } = (child as OptionElement).props;
    const text = nodeText(label);
    out.push({ value: String(value ?? text), label, text, disabled: !!disabled });
  });
  return out;
}

// Cùng dáng ô nhập (fields.tsx): nền theo ngữ cảnh, vòng focus bằng outline trong suốt đổi màu
const TRIGGER =
  'field flex h-10 w-full items-center gap-2 rounded-field px-3.5 text-left text-[15px] text-main ' +
  'outline-3 outline-offset-0 outline-solid outline-transparent transition-[outline-color,background-color] duration-150 ' +
  'focus-visible:outline-brand/30 disabled:cursor-not-allowed disabled:opacity-55';

// ============================================================
// Select - ô chọn tự vẽ theo token theme, thay <select> gốc của trình duyệt.
// Danh sách render qua portal + position fixed để không bị Modal/Drawer (overflow-y-auto) cắt mất.
// ============================================================
export function Select({
  value,
  onChange,
  children,
  id,
  className,
  disabled,
  invalid,
  placeholder = 'Chọn...',
  'aria-label': ariaLabel,
}: SelectProps) {
  const options = useMemo(() => collectOptions(children), [children]);
  const current = String(value ?? '');
  const selected = options.find((o) => o.value === current);
  // Option disabled trùng giá trị hiện tại (vd "Chọn loại xe") đóng vai trò placeholder
  const showPlaceholder = !selected || selected.disabled;

  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const [rect, setRect] = useState<{ top: number; left: number; width: number; up: boolean } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ text: '', at: 0 });
  const listId = useId();

  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    // Lật lên trên khi phía dưới không đủ chỗ cho danh sách (cao tối đa 280px)
    const up = window.innerHeight - r.bottom < 300 && r.top > window.innerHeight - r.bottom;
    setRect({ top: up ? r.top - 6 : r.bottom + 6, left: r.left, width: r.width, up });
  }, []);

  const openList = () => {
    if (disabled) return;
    place();
    setCursor(Math.max(0, options.findIndex((o) => o.value === current)));
    setOpen(true);
  };

  const close = (focus = true) => {
    setOpen(false);
    if (focus) triggerRef.current?.focus();
  };

  const pick = (option: SelectOption) => {
    if (option.disabled) return;
    if (option.value !== current) onChange?.({ target: { value: option.value }, currentTarget: { value: option.value } });
    close();
  };

  useLayoutEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !listRef.current?.contains(target)) close(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open || cursor < 0) return;
    listRef.current?.children[cursor]?.scrollIntoView({ block: 'nearest' });
  }, [open, cursor]);

  const move = (from: number, step: 1 | -1) => {
    for (let i = from + step; i >= 0 && i < options.length; i += step) {
      if (!options[i].disabled) return i;
    }
    return from;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setCursor((c) => move(c, 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setCursor((c) => move(c, -1));
        break;
      case 'Home':
        e.preventDefault();
        setCursor(move(-1, 1));
        break;
      case 'End':
        e.preventDefault();
        setCursor(move(options.length, -1));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (options[cursor]) pick(options[cursor]);
        break;
      case 'Escape':
        // Chặn lan lên document để Esc chỉ đóng danh sách, không đóng luôn Modal chứa nó
        e.preventDefault();
        e.stopPropagation();
        close();
        break;
      case 'Tab':
        close(false);
        break;
      default:
        if (e.key.length === 1) {
          const now = Date.now();
          const t = typeahead.current;
          t.text = (now - t.at > 700 ? '' : t.text) + e.key.toLowerCase();
          t.at = now;
          const hit = options.findIndex((o) => !o.disabled && o.text.toLowerCase().startsWith(t.text));
          if (hit >= 0) setCursor(hit);
        }
    }
  };

  return (
    <div className={twMerge('relative w-full min-w-0', className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        className={clsx(TRIGGER, invalid ? 'outline-2 outline-danger/55' : open && 'outline-brand/30')}
      >
        <span className={clsx('min-w-0 flex-1 truncate', showPlaceholder && 'text-muted')}>
          {showPlaceholder ? (selected?.label ?? placeholder) : selected.label}
        </span>
        <Icon
          name="chevronDown"
          size={15}
          strokeWidth={2.2}
          className={clsx('shrink-0 text-muted transition-transform duration-300 ease-expo', open && 'rotate-180 text-brand')}
        />
      </button>

      {open &&
        rect &&
        createPortal(
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            style={{ top: rect.top, left: rect.left, minWidth: rect.width }}
            className={clsx(
              // z-80: nằm trên Modal/Drawer (z-70)
              'fixed z-80 max-h-[300px] max-w-[calc(100vw-2rem)] animate-palette-in overflow-y-auto rounded-2xl glass-strong p-1.5',
              rect.up && '-translate-y-full',
            )}
          >
            {options.map((option, index) => {
              const isSelected = option.value === current;
              return (
                <li
                  key={option.value}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled}
                  onMouseEnter={() => !option.disabled && setCursor(index)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(option)}
                  className={clsx(
                    'flex min-h-9 items-center gap-2.5 rounded-[10px] px-3 py-1.5 text-[14.5px] whitespace-nowrap transition-colors duration-100',
                    option.disabled
                      ? 'cursor-default text-muted opacity-60'
                      : clsx('cursor-pointer text-main', cursor === index && 'bg-main/[0.07]'),
                    isSelected && 'font-semibold',
                  )}
                >
                  <span className="min-w-0 flex-1">{option.label}</span>
                  <Icon
                    name="check"
                    size={14}
                    strokeWidth={2.4}
                    className={clsx('shrink-0 text-brand', isSelected ? 'opacity-100' : 'opacity-0')}
                  />
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </div>
  );
}
