import { useRef } from 'react';
import { clsx } from 'clsx';
import { Avatar } from '@shared/ui/Avatar';
import { PlateTag } from '@shared/ui/PlateTag';
import { formatPlateInput } from '../libs/plate-format';
import { useVehicleOwnerLookup } from '../libs/use-vehicle-owner-lookup';

// ============================================================
// Ô nhập biển số dùng chung cho tab Thủ công và popup khi AI thất bại: dáng tấm biển thật cho dễ đối
// chiếu với ảnh camera, tự viết hoa và thêm dấu, Enter để xác nhận, bấm gợi ý để khỏi gõ.
// ============================================================
export function PlateInput({
  id,
  value,
  onChange,
  onSubmit,
  suggestions = [],
  suggestionLabel = 'Gợi ý',
  autoFocus,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  suggestions?: string[];
  suggestionLabel?: string;
  autoFocus?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-2.5">
      <label htmlFor={id} className="px-1 text-[13px] font-medium text-muted">
        Biển số
      </label>
      <input
        ref={inputRef}
        id={id}
        value={value}
        autoFocus={autoFocus}
        autoComplete="off"
        spellCheck={false}
        placeholder="51H-123.45"
        onChange={(e) => onChange(formatPlateInput(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onSubmit?.();
          }
        }}
        // Biển thật luôn nền trắng chữ đen, giữ nguyên ở cả chế độ tối (giống PlateTag)
        className={clsx(
          'h-14 w-full rounded-[12px] border-2 border-black/80 bg-white px-4 text-center text-[26px] leading-none font-bold',
          'tracking-[0.04em] text-black tabular-nums outline-none placeholder:font-semibold placeholder:text-black/25',
          'focus:ring-4 focus:ring-brand/30',
        )}
      />

      {suggestions.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="px-1 text-[13px] font-medium text-muted">{suggestionLabel}</span>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((plate) => (
              <button
                key={plate}
                type="button"
                onClick={() => {
                  onChange(plate);
                  inputRef.current?.focus();
                }}
                className="rounded-[9px] transition-transform duration-200 ease-expo hover:scale-105 active:scale-95"
              >
                <PlateTag plate={plate} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Chủ xe của biển đang nhập - để bảo vệ thấy trước xe sẽ gắn cho ai hay là khách vãng lai. */
export function PlateOwnerPreview({ plate, guestText }: { plate: string; guestText: string }) {
  const { result, isLooking } = useVehicleOwnerLookup(plate);
  if (plate.trim().length === 0) return null;

  return (
    <div className="rounded-[16px] bg-main/[0.035] px-4 py-3">
      {isLooking && <p className="text-[14px] text-muted">Đang tra cứu…</p>}
      {!isLooking && result && !result.exists && <p className="text-[14px] text-muted">{guestText}</p>}
      {!isLooking && result?.exists && !result.owner && (
        <p className="text-[14px] text-warning">Xe đã đăng ký nhưng chủ xe không còn hiệu lực.</p>
      )}
      {result?.owner && (
        <div className="flex items-center gap-3">
          <Avatar name={result.owner.fullName ?? result.owner.email} size={36} />
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-medium text-main">{result.owner.fullName ?? result.owner.email}</span>
            <span className="block truncate text-[13px] text-muted">
              {result.owner.email}
              {result.owner.phoneNumber ? `, ${result.owner.phoneNumber}` : ''}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
