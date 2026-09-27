import type { Page, APIRequestContext } from '@playwright/test';

// ============================================================
// Helper đăng nhập cho test e2e - dùng tài khoản master (ADMIN). Tài khoản ADMIN được backend bỏ
// qua bước xác nhận thiết bị mới (xem auth.service.ts: "Tài khoản master (admin) không cần xác
// nhận thiết bị — cấp token luôn"), nên không bao giờ gặp màn hình nhập OTP dù mỗi lần Playwright
// chạy đều dùng 1 browser context mới (localStorage rỗng -> deviceFingerprint mới mỗi lần).
// ============================================================
export const ADMIN_EMAIL = 'master@unipark.edu.vn';
export const ADMIN_PASSWORD = '@Master123';
export const BACKEND_BASE_URL = 'http://localhost:3000';

export async function loginAsAdminUi(page: Page): Promise<void> {
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.fill('#login-email', ADMIN_EMAIL);
  await page.fill('#login-password', ADMIN_PASSWORD);
  await page.click('#login-submit-btn');
  await page.waitForURL(/\/(dashboard)?$/, { timeout: 15_000 }).catch(() => {
    // Một số môi trường điều hướng thẳng vào trang khác sau đăng nhập - không chặn test vì
    // bước tiếp theo (goto '/gate-monitor') sẽ tự xác nhận phiên đăng nhập còn hiệu lực hay không.
  });
}

/** Lấy access token qua API thẳng (không qua UI) - dùng để chuẩn bị dữ liệu test (tạo phiên
 * checkin, gọi webhook SePay) nhanh hơn và ổn định hơn so với thao tác lặp lại trên UI. */
export async function getAdminAccessToken(request: APIRequestContext): Promise<string> {
  const res = await request.post(`${BACKEND_BASE_URL}/auth/login`, {
    data: {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      deviceFingerprint: 'playwright-e2e-admin-device',
      deviceName: 'Playwright E2E',
    },
  });
  const body = await res.json();
  const data = body.data ?? body; // TransformInterceptor bọc {success,code,message,data}
  return data.accessToken;
}
