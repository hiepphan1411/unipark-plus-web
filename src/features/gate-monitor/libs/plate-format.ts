/** Bỏ dấu để so khớp khi bảo vệ gõ tắt: "12345" vẫn ra "51H-123.45". */
export function compactPlate(plate: string): string {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Tự thêm dấu khi gõ: "51h12345" -> "51H-123.45", "59x112345" -> "59X1-123.45". BE so biển số
 * nguyên văn (giữ cả "-" và ".") nên phải ra đúng định dạng thì mới khớp xe đã đăng ký. Dấu chỉ
 * thêm khi đã có ký tự theo sau, nếu không phím xoá lùi sẽ bị kẹt ở dấu vừa tự thêm.
 * Biển không theo mẫu (vd "29-Y3036.58") thì để nguyên như bảo vệ gõ.
 */
export function formatPlateInput(raw: string): string {
  const upper = raw.toUpperCase();
  if (/^\d{2}-/.test(upper)) return upper;
  const match = /^(\d{2}[A-Z]{1,2})(\d{0,6})$/.exec(compactPlate(upper));
  if (!match) return upper;

  const [, prefix, digits] = match;
  // 6 số sau chữ cái: số đầu thuộc seri xe máy (59X1), 5 số còn lại mới là số đăng ký
  const series = digits.length === 6 ? prefix + digits[0] : prefix;
  const number = digits.length === 6 ? digits.slice(1) : digits;
  if (!number) return series;
  return `${series}-${number.length === 5 ? `${number.slice(0, 3)}.${number.slice(3)}` : number}`;
}

/** Biển trong danh sách có chứa đoạn đang gõ - gõ vài số cuối là ra xe, không cần gõ cả biển. */
export function matchPlates(plates: string[], typed: string, limit = 6): string[] {
  const query = compactPlate(typed);
  const unique = [...new Set(plates)];
  return (query ? unique.filter((plate) => compactPlate(plate).includes(query)) : unique).slice(0, limit);
}
