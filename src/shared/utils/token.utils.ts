// ============================================================
// Token Utilities
// ============================================================

const ACCESS_TOKEN_KEY = 'unipark_access_token';

/** Lưu access token vào localStorage */
export function saveAccessToken(token: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

/** Lấy access token từ localStorage */
export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

/** Xóa access token khỏi localStorage */
export function removeAccessToken(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
}

/** Giải mã JWT payload (base64) – KHÔNG verify signature */
export function decodeJwtPayload<T = Record<string, unknown>>(
  token: string
): T | null {
  try {
    const base64 = token.split('.')[1];
    const decoded = atob(base64.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded) as T;
  } catch {
    return null;
  }
}

/** Kiểm tra token có hết hạn chưa (dựa vào field exp) */
export function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload<{ exp?: number }>(token);
  if (!payload?.exp) return true;
  return Date.now() >= payload.exp * 1000;
}
