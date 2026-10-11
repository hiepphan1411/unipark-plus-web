import { clsx } from 'clsx';

/** "Nguyễn Văn An" -> "NA"; "an.nguyen@iuh.edu.vn" -> "AN" - cùng quy tắc initialsOf bên mobile. */
export function initialsOf(nameOrEmail?: string | null): string {
  if (!nameOrEmail) return 'U';
  const source = nameOrEmail.includes('@') ? nameOrEmail.split('@')[0].replace(/[._-]+/g, ' ') : nameOrEmail;
  const words = source.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'U';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

// ============================================================
// Avatar - chữ cái đầu + cuối của tên trên nền màu nhấn nhạt (như Avatar bên mobile): avatar là
// thông tin phụ, không nên tranh chú ý với nút hành động bằng khối màu đặc.
// ============================================================
export function Avatar({ name, size = 36, className }: { name?: string | null; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      className={clsx(
        'grid shrink-0 place-items-center rounded-full bg-brand-soft font-semibold tracking-[-.02em] text-brand',
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
