import { test, expect } from '@playwright/test';
import { loginAsAdminUi, getAdminAccessToken, BACKEND_BASE_URL } from './helpers/auth.js';
import { readBackendEnvValue } from './helpers/backend-env.js';

// ============================================================
// Test luồng chính của 3 tài liệu docs/testing/*.md, chạy nhắm thẳng vào môi trường dev thật
// đang chạy (backend + AI service + web phải tự khởi động tay trước, xem mục "Khởi động source"
// của từng tài liệu) - KHÔNG mock gì, đúng cách dự án đã test từ trước tới giờ.
// ============================================================

test.describe('Gate console - luồng chính', () => {
  test('Checkin thủ công: quẹt thẻ RFID + xác nhận -> ghi nhận lượt gửi xe', async ({ page }) => {
    await loginAsAdminUi(page);
    await page.goto('/gate-monitor', { waitUntil: 'networkidle' });

    await page.fill('#gate-console-entry-card-uid', 'RFID_STD_102');
    await page.fill('#gate-console-entry-plate', '29A-123.45');
    await page.click('#gate-console-entry-submit-btn');

    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Xác nhận' }).click();

    await expect(page.getByText(/Đã mở barrier và ghi nhận lượt gửi xe/)).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/29A-123\.45/).first()).toBeVisible();

    await page.getByRole('button', { name: /L.m m.i/ }).click();
    await expect(page.locator('#gate-console-entry-card-uid')).toHaveValue('');
    await expect(page.locator('#gate-console-entry-plate')).toHaveValue('');
    await expect(
      page.getByText(/Đã mở barrier và ghi nhận lượt gửi xe/),
    ).not.toBeVisible();
  });

  test('Checkout - trừ ví/gói: xác nhận check-out hiện đúng banner phương thức thanh toán', async ({
    page,
    request,
  }) => {
    const token = await getAdminAccessToken(request);
    const plate = '30E-888.88';

    // Chuẩn bị phiên đang mở qua API thẳng - nhanh và ổn định hơn lặp lại thao tác UI.
    await request.post(`${BACKEND_BASE_URL}/vehicle-checkin/checkin/manual-override`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { cardUid: 'RFID_LEC_205', plate },
    });

    await loginAsAdminUi(page);
    await page.goto('/gate-monitor', { waitUntil: 'networkidle' });

    await page.fill('#manual-checkout-plate', plate);
    await page.click('#manual-checkout-submit-btn');

    // Không đòi đúng 1 nhánh cụ thể (phụ thuộc số dư ví thật tại thời điểm chạy) - chỉ cần 1
    // trong các banner phương thức thanh toán hợp lệ xuất hiện, xác nhận luồng chạy thông suốt.
    const banner = page.locator('text=/Đang có gói hiệu lực|Đã trừ ví UniPark\\+|Ví không đủ/');
    await expect(banner.first()).toBeVisible({ timeout: 15_000 });
  });

  test('Checkout khách vãng lai: hiện QR SePay, tự xác nhận qua webhook không cần reload', async ({
    page,
    request,
  }) => {
    // Tạo phiên vãng lai bằng ảnh mẫu AI service (đọc ra biển số cố định theo README ai-service).
    const imagePath = 'D:/Project/UniPark+/unipark-plus-ai-service/assets/motorbike02.jpg';
    const sessionRes = await request.post(`${BACKEND_BASE_URL}/vehicle-checkin/sessions`, {
      multipart: { image: { name: 'motorbike02.jpg', mimeType: 'image/jpeg', buffer: await readFile(imagePath) } },
    });
    const sessionBody = (await sessionRes.json()).data;
    const entryPlate: string = sessionBody.entryPlate;

    await loginAsAdminUi(page);
    await page.goto('/gate-monitor', { waitUntil: 'networkidle' });

    await page.fill('#manual-checkout-plate', entryPlate);
    await page.click('#manual-checkout-submit-btn');

    await expect(page.getByAltText('QR chuyển khoản SePay')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Đang chờ khách chuyển khoản…')).toBeVisible();

    const bodyText = (await page.textContent('body')) ?? '';
    const referenceCode = bodyText.match(/Mã tham chiếu:\s*([A-Z0-9]+)/)?.[1];
    const fee = bodyText.match(/Phí gửi xe:\s*([\d.]+)\s*đ/)?.[1]?.replace(/\./g, '');
    expect(referenceCode, 'phải đọc được referenceCode từ UI').toBeTruthy();
    expect(fee, 'phải đọc được phí từ UI').toBeTruthy();

    const sepayApiKey = readBackendEnvValue('SEPAY_WEBHOOK_API_KEY');
    await request.post(`${BACKEND_BASE_URL}/payment/sepay-webhook`, {
      headers: { Authorization: `Apikey ${sepayApiKey}` },
      data: {
        id: Date.now(),
        gateway: 'Vietcombank',
        transactionDate: new Date().toISOString(),
        accountNumber: '0123456789',
        content: `NGUYEN VAN A chuyen tien ${referenceCode}`,
        transferType: 'in',
        transferAmount: Number(fee),
        accumulated: 0,
        description: 'Playwright e2e test',
      },
    });

    // Không reload trang - UI phải tự cập nhật qua WebSocket /ws/gate-monitor.
    await expect(page.getByText('Đã thanh toán qua SePay - xe có thể rời bãi')).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByAltText('QR chuyển khoản SePay')).not.toBeVisible();

    await page.getByRole('button', { name: /L.m m.i/ }).click();
    await expect(page.locator('#manual-checkout-plate')).toHaveValue('');
    await expect(
      page.getByText('Đã thanh toán qua SePay - xe có thể rời bãi'),
    ).not.toBeVisible();
  });
});

async function readFile(path: string): Promise<Buffer> {
  const { readFile: fsReadFile } = await import('node:fs/promises');
  return fsReadFile(path);
}
