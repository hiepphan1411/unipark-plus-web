import { defineConfig, devices } from '@playwright/test';

// ============================================================
// Playwright config - test tự động hoá luồng chính của các tài liệu
// docs/testing/*.md. KHÔNG tự bật webServer (backend/AI-service/web phải tự khởi động tay theo
// đúng mục "Khởi động source" của từng tài liệu test) - Playwright ở đây chỉ điều khiển trình
// duyệt, không quản lý vòng đời 3 tiến trình dev.
//
// Dùng channel 'msedge' (Edge hệ thống có sẵn) thay vì tải Chromium riêng - đúng quy ước đã dùng
// khi test tay bằng script Playwright trong suốt quá trình xây các tính năng SePay/gate-console.
// ============================================================
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'edge',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
    {
      name: 'mobile-edge',
      use: { ...devices['Pixel 7'], channel: 'msedge' },
    },
  ],
});
