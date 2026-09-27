import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

// ============================================================
// Đọc trực tiếp unipark-plus-core/.env để lấy SEPAY_WEBHOOK_API_KEY hiện hành - tránh hardcode
// giá trị dev có thể đổi bất kỳ lúc nào (đã đổi ít nhất 1 lần trong quá trình phát triển).
// ============================================================
const currentDir = dirname(fileURLToPath(import.meta.url));

export function readBackendEnvValue(key: string): string {
  const envPath = resolve(currentDir, '../../../../unipark-plus-core/.env');
  const content = readFileSync(envPath, 'utf-8');
  const match = content.match(new RegExp(`^${key}=(.*)$`, 'm'));
  if (!match) {
    throw new Error(`Không tìm thấy ${key} trong ${envPath}`);
  }
  return match[1].trim();
}
