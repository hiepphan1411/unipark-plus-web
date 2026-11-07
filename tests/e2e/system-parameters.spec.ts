import { test, expect, type Page } from "@playwright/test";

type SystemParameterDataType =
  | "string"
  | "number"
  | "boolean"
  | "url"
  | "html"
  | "file"
  | "image"
  | "secret";
interface SystemParameterItem {
  id: number;
  tag: string;
  value: string | null;
  defaultValue: string | null;
  description: string | null;
  module: string | null;
  dataType: SystemParameterDataType;
  isVisible: boolean;
  isConfigWeb: boolean;
  isMulti: boolean;
  sortOrder: number;
  createdBy: number | null;
  updatedBy: number | null;
  createdAt: string;
  updatedAt: string | null;
  valueMasked: boolean;
  defaultValueMasked: boolean;
}

// All API calls are mocked: these tests never write application parameters or contact hardware.
const BASE_URL =
  process.env.SYSTEM_PARAMETERS_BASE_URL ?? "http://127.0.0.1:5187";
const LIMIT_MESSAGE = "Tổng dữ liệu cấu hình vượt 100 KiB";
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
  "base64",
);

function parameter(
  id: number,
  overrides: Partial<SystemParameterItem> = {},
): SystemParameterItem {
  return {
    id,
    tag: "PARAM_" + id,
    value: "sample",
    defaultValue: "sample",
    description: "Fixture parameter",
    module: "app",
    dataType: "string",
    isVisible: true,
    isConfigWeb: true,
    isMulti: false,
    sortOrder: id,
    createdBy: 1,
    updatedBy: null,
    createdAt: "2026-10-18T00:00:00.000Z",
    updatedAt: null,
    valueMasked: false,
    defaultValueMasked: false,
    ...overrides,
  };
}

async function setupApi(page: Page, role = "admin") {
  const state = {
    items: [
      parameter(1, {
        tag: "PACKAGE_REFUND_WINDOW_HOURS",
        value: "48",
        defaultValue: "48",
        module: "payment",
        dataType: "number",
      }),
      parameter(2, {
        tag: "PACKAGE_REFUND_ALLOW_IF_USED",
        value: "false",
        defaultValue: "false",
        module: "payment",
        dataType: "boolean",
      }),
      parameter(3, {
        tag: "SMTP_TEST_SECRET",
        value: "fixture-private-value",
        defaultValue: "fixture-private-default",
        module: "mail",
        dataType: "secret",
        isVisible: false,
        isConfigWeb: false,
      }),
      parameter(4, {
        tag: "WELCOME_TEXT",
        description: "Lời chào cho người dùng",
        module: "app",
      }),
    ],
    writes: [] as { method: string; payload: Record<string, unknown> }[],
    listRequests: 0,
    failList: false,
    failNextWrite: false,
    waitForWrite: null as Promise<void> | null,
  };
  const user = {
    id: 1,
    email: "system-parameters@test.local",
    fullName: "Parameter Test",
    role,
    status: "ACTIVE",
    reputationPoint: 100,
    createdAt: "2026-10-18T00:00:00.000Z",
  };
  await page.addInitScript((user) => {
    localStorage.setItem(
      "unipark_access_token",
      "system-parameters-test-token",
    );
    localStorage.setItem(
      "unipark-auth",
      JSON.stringify({
        state: {
          user,
          accessToken: "system-parameters-test-token",
          isAuthenticated: true,
        },
        version: 0,
      }),
    );
  }, user);
  await page.routeWebSocket("**/*", (socket) => socket.close());
  const response = (item: SystemParameterItem) =>
    item.dataType === "secret"
      ? {
          ...item,
          value: null,
          defaultValue: null,
          valueMasked: !!item.value,
          defaultValueMasked: !!item.defaultValue,
        }
      : { ...item, valueMasked: false, defaultValueMasked: false };
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const endpoint = url.pathname.replace(/^\/api(?=\/)/, "");
    const isApi =
      /^\/(auth|admin|system|vehicle-checkin|notifications|dashboard|reputation)(\/|$)/.test(
        endpoint,
      );
    if (!isApi && url.origin === new URL(BASE_URL).origin)
      return route.continue();
    const headers = {
      "access-control-allow-origin": req.headers().origin ?? "*",
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type, authorization",
      "access-control-allow-methods": "GET, POST, PATCH, OPTIONS",
    };
    const reply = (data: unknown, status = 200, message = "OK") =>
      route.fulfill({
        status,
        headers,
        contentType: "application/json",
        body: JSON.stringify({
          success: status < 400,
          code: status,
          message,
          data,
          pagination: null,
        }),
      });
    if (req.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    if (endpoint === "/auth/me") return reply(user);
    if (endpoint.startsWith("/system/parameters")) {
      if (req.method() === "GET") {
        state.listRequests++;
        if (state.failList)
          return reply(null, 403, "Không có quyền đọc tham số");
        if (endpoint.includes("/by-tag/")) {
          const tag = decodeURIComponent(endpoint.split("/by-tag/")[1]);
          const item = state.items.find((entry) => entry.tag === tag);
          return item
            ? reply(response(item))
            : reply(null, 404, "System parameter not found");
        }
        return reply(state.items.map(response));
      }
      const payload = req.postDataJSON() as Record<string, unknown>;
      state.writes.push({ method: req.method(), payload });
      if (state.waitForWrite) await state.waitForWrite;
      if (state.failNextWrite) {
        state.failNextWrite = false;
        return reply(null, 409, "System parameter tag already exists");
      }
      expect(
        Buffer.byteLength(JSON.stringify(payload), "utf8"),
      ).toBeLessThanOrEqual(100 * 1024);
      if (req.method() === "POST") {
        expect(payload).toHaveProperty("tag");
        expect(payload).toHaveProperty("value");
        expect(payload).toHaveProperty("dataType");
        const item = parameter(
          Math.max(...state.items.map((entry) => entry.id)) + 1,
          payload as Partial<SystemParameterItem>,
        );
        item.defaultValue = (payload.defaultValue ?? payload.value) as string;
        state.items.push(item);
        return reply(response(item), 201);
      }
      const item = state.items.find(
        (entry) => entry.id === Number(endpoint.split("/").at(-1)),
      );
      if (!item) return reply(null, 404, "System parameter not found");
      Object.assign(item, payload);
      return reply(response(item));
    }
    if (
      endpoint.startsWith("/admin/rfid-card-batches") ||
      endpoint.startsWith("/admin/rfid-card-requests")
    ) {
      return reply({ items: [], total: 0, page: 1, limit: 15 });
    }
    if (endpoint === "/reputation/me")
      return reply({ items: [], reputationPoint: 100 });
    return reply([]);
  });
  return state;
}

async function openPage(page: Page) {
  await page.goto("/system-parameters");
  await expect(
    page.getByRole("heading", { name: "Cấu hình hệ thống", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("table")
      .getByText("PACKAGE_REFUND_WINDOW_HOURS", { exact: true }),
  ).toBeVisible();
}

async function select(page: Page, selector: string, label: string) {
  await page.locator(selector).click();
  await page.getByRole("option", { name: label, exact: true }).click();
}

async function add(page: Page, tag: string) {
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.locator("#sp-tag").fill(tag);
}

for (const viewport of [
  { name: "desktop", width: 1440, height: 1000 },
  { name: "mobile", width: 390, height: 844 },
]) {
  test.describe(viewport.name, () => {
    test.use({
      baseURL: BASE_URL,
      viewport: { width: viewport.width, height: viewport.height },
    });

    test("lists parameters and combines search, module, type and visibility filters", async ({
      page,
    }) => {
      const state = await setupApi(page);
      await openPage(page);
      const table = page.getByRole("table");
      await expect(table.locator("tbody tr")).toHaveCount(4);
      await page.screenshot({
        path: test.info().outputPath("list.png"),
        fullPage: true,
      });
      await page
        .getByPlaceholder("Tìm theo tag, module, mô tả...")
        .fill("lời chào");
      await expect(table.locator("tbody tr")).toHaveCount(1);
      await expect(table).toContainText("WELCOME_TEXT");
      await page.getByPlaceholder("Tìm theo tag, module, mô tả...").fill("");
      await select(page, '[aria-label="Lọc module"]', "payment");
      await expect(table.locator("tbody tr")).toHaveCount(2);
      await select(page, '[aria-label="Lọc kiểu dữ liệu"]', "Đúng/sai");
      await expect(table).toContainText("PACKAGE_REFUND_ALLOW_IF_USED");
      await expect(table.locator("tbody tr")).toHaveCount(1);
      await select(page, '[aria-label="Lọc hiển thị"]', "Đang ẩn");
      await expect(table).toContainText("Không có cấu hình nào được tìm thấy.");
      await select(page, '[aria-label="Lọc hiển thị"]', "Đang hiển thị");
      await select(page, '[aria-label="Lọc cấu hình web"]', "Không config web");
      await expect(table).toContainText("Không có cấu hình nào được tìm thấy.");
      expect(state.writes).toHaveLength(0);
    });

    const dataTypes: {
      type: SystemParameterDataType;
      label: string;
      value: string;
    }[] = [
      { type: "string", label: "Văn bản", value: "Nội dung kiểm thử" },
      { type: "number", label: "Số", value: "12.5" },
      { type: "boolean", label: "Đúng/sai", value: "true" },
      { type: "url", label: "URL", value: "https://example.test/config" },
      { type: "html", label: "HTML", value: "<b>Nội dung</b>" },
      { type: "file", label: "Tệp", value: "data:text/plain;base64," },
      { type: "image", label: "Hình ảnh", value: "data:image/png;base64," },
      { type: "secret", label: "Secret", value: "fixture-new-secret" },
    ];
    for (const { type, label, value } of dataTypes) {
      test("creates " + type + " and refreshes the list", async ({ page }) => {
        const state = await setupApi(page);
        await openPage(page);
        await add(page, " new_" + type + " ");
        await select(page, "#sp-data-type", label);
        if (type === "boolean") await page.locator("#sp-value").check();
        else if (type === "file" || type === "image") {
          await page.locator("#sp-value-upload").setInputFiles({
            name: type === "image" ? "sample.png" : "sample.txt",
            mimeType: type === "image" ? "image/png" : "text/plain",
            buffer: type === "image" ? PNG : Buffer.from("small test file"),
          });
          await expect(
            page.getByRole("button", { name: "Xóa tệp", exact: true }),
          ).toBeVisible();
        } else await page.locator("#sp-value").fill(value);
        if (type === "number")
          await page.screenshot({
            path: test.info().outputPath("form.png"),
            fullPage: true,
          });
        await page
          .getByRole("button", { name: "Tạo tham số", exact: true })
          .click();
        await expect(page.getByRole("dialog")).toBeHidden();
        await expect(page.getByRole("table")).toContainText(
          "NEW_" + type.toUpperCase(),
        );
        expect(state.writes).toHaveLength(1);
        const payload = state.writes[0].payload;
        expect(payload).toMatchObject({
          tag: "NEW_" + type.toUpperCase(),
          dataType: type,
        });
        if (type === "file" || type === "image")
          expect(String(payload.value)).toContain(value);
        else expect(payload.value).toBe(value);
        expect(state.listRequests).toBeGreaterThan(1);
        if (type === "secret") {
          expect(payload).toMatchObject({
            isVisible: false,
            isConfigWeb: false,
          });
          await expect(page.getByRole("table")).not.toContainText(value);
        }
      });
    }

    test("edits both refund parameters using canonical number and boolean strings", async ({
      page,
    }) => {
      const state = await setupApi(page);
      await openPage(page);
      await page
        .getByRole("table")
        .getByText("PACKAGE_REFUND_WINDOW_HOURS", { exact: true })
        .click();
      await page.locator("#sp-value").fill("24");
      await page.getByRole("button", { name: "Lưu thay đổi" }).click();
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(
        page
          .getByRole("table")
          .locator("tr")
          .filter({ hasText: "PACKAGE_REFUND_WINDOW_HOURS" }),
      ).toContainText("24");
      await page
        .getByRole("table")
        .getByText("PACKAGE_REFUND_ALLOW_IF_USED", { exact: true })
        .click();
      await page.locator("#sp-value").check();
      await page.getByRole("button", { name: "Lưu thay đổi" }).click();
      await expect(page.getByRole("dialog")).toBeHidden();
      expect(state.writes.map((entry) => entry.method)).toEqual([
        "PATCH",
        "PATCH",
      ]);
      expect(state.writes[0].payload.value).toBe("24");
      expect(state.writes[1].payload.value).toBe("true");
    });

    test("preserves masked secrets and defaults when left blank, and accepts a replacement", async ({
      page,
    }) => {
      const state = await setupApi(page);
      await openPage(page);
      await expect(page.getByRole("table")).not.toContainText(
        "fixture-private-value",
      );
      await page
        .getByRole("table")
        .getByText("SMTP_TEST_SECRET", { exact: true })
        .click();
      await expect(page.locator("#sp-value")).toHaveValue("");
      await expect(page.locator("#sp-default-value")).toHaveValue("");
      await page.locator("#sp-description").fill("Updated description");
      await page.getByRole("button", { name: "Lưu thay đổi" }).click();
      await expect(page.getByRole("dialog")).toBeHidden();
      expect(state.writes[0].payload).not.toHaveProperty("value");
      expect(state.writes[0].payload).not.toHaveProperty("defaultValue");
      expect(state.items[2].value).toBe("fixture-private-value");
      expect(state.items[2].defaultValue).toBe("fixture-private-default");
      await page
        .getByRole("table")
        .getByText("SMTP_TEST_SECRET", { exact: true })
        .click();
      await page.locator("#sp-value").fill("fixture-replacement");
      await page.getByRole("button", { name: "Lưu thay đổi" }).click();
      await expect(page.getByRole("dialog")).toBeHidden();
      expect(state.writes[1].payload.value).toBe("fixture-replacement");
      expect(state.writes[1].payload).not.toHaveProperty("defaultValue");
      await expect(page.getByRole("table")).not.toContainText(
        "fixture-replacement",
      );
    });

    test("normalizes booleans when changing data types", async ({ page }) => {
      const state = await setupApi(page);
      state.items[3].value = "legacy text";
      state.items[3].defaultValue = " TRUE ";
      await openPage(page);
      await page
        .getByRole("table")
        .getByText("WELCOME_TEXT", { exact: true })
        .click();
      await select(page, "#sp-data-type", "Đúng/sai");
      await expect(page.locator("#sp-value")).not.toBeChecked();
      await expect(page.locator("#sp-default-value")).toBeChecked();
      await page.getByRole("button", { name: "Lưu thay đổi" }).click();
      await expect(page.getByRole("dialog")).toBeHidden();
      expect(state.writes[0].payload).toMatchObject({
        dataType: "boolean",
        value: "false",
        defaultValue: "true",
      });
    });

    test("validates duplicate tags, tag syntax, number, URL and sort order before saving", async ({
      page,
    }) => {
      const state = await setupApi(page);
      await openPage(page);
      await add(page, "package_refund_window_hours");
      const save = page.getByRole("button", {
        name: "Tạo tham số",
        exact: true,
      });
      await expect(
        page.getByText("Tag đã tồn tại.", { exact: true }),
      ).toBeVisible();
      await expect(save).toBeDisabled();
      await page.locator("#sp-tag").fill("bad tag!");
      await expect(save).toBeDisabled();
      await page.locator("#sp-tag").fill("VALID_TAG");
      await expect(page.locator("#sp-tag")).toHaveAttribute("maxlength", "100");
      await page.locator("#sp-sort").fill("-1");
      await expect(save).toBeDisabled();
      await page.locator("#sp-sort").fill("0");
      await select(page, "#sp-data-type", "Số");
      await expect(save).toBeDisabled();
      await page.locator("#sp-value").fill("12.5");
      await expect(save).toBeEnabled();
      await select(page, "#sp-data-type", "URL");
      await page.locator("#sp-value").fill("not a URL");
      await expect(save).toBeDisabled();
      await expect(
        page.getByText("URL không hợp lệ.", { exact: true }),
      ).toBeVisible();
      expect(state.writes).toHaveLength(0);
    });

    test("keeps the dialog open and blocks duplicate saves while a request is pending", async ({
      page,
    }) => {
      const state = await setupApi(page);
      let release = () => {};
      state.waitForWrite = new Promise<void>((resolve) => {
        release = resolve;
      });
      try {
        await openPage(page);
        await add(page, "ONE_REQUEST");
        await page.locator("#sp-value").fill("once");
        const save = page.getByRole("button", { name: /Tạo tham số$/ });
        await save.evaluate((button) => {
          if (!(button instanceof HTMLButtonElement)) {
            throw new Error("Expected a save button");
          }
          button.click();
          button.click();
        });
        await expect.poll(() => state.writes.length).toBe(1);
        await expect(save).toBeDisabled();
        await page.getByRole("button", { name: "Đóng", exact: true }).click();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Hủy", exact: true }),
        ).toBeDisabled();
        await expect(
          page.getByRole("button", { name: "Thêm", exact: true }),
        ).toBeDisabled();
        release();
        await expect(page.getByRole("dialog")).toBeHidden();
        expect(state.writes).toHaveLength(1);
        await add(page, "NEXT_FORM");
        await expect(page.locator("#sp-value")).toHaveValue("");
        await page.getByRole("button", { name: "Hủy", exact: true }).click();
        await expect(page.getByRole("dialog")).toBeHidden();
      } finally {
        release();
      }
    });

    test("shows API errors and allows a successful retry", async ({ page }) => {
      const state = await setupApi(page);
      state.failNextWrite = true;
      await openPage(page);
      await add(page, "RETRY_TAG");
      await page.locator("#sp-value").fill("retry value");
      const save = page.getByRole("button", {
        name: "Tạo tham số",
        exact: true,
      });
      await save.click();
      await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
        "System parameter tag already exists",
      );
      await expect(save).toBeEnabled();
      await save.click();
      await expect(page.getByRole("dialog")).toBeHidden();
      expect(state.writes).toHaveLength(2);
    });

    for (const kind of ["file", "image", "combined-files", "utf8"] as const) {
      test(
        "blocks an oversized " + kind + " JSON payload before an API call",
        async ({ page }) => {
          const state = await setupApi(page);
          await openPage(page);
          await add(page, "LARGE_PAYLOAD");
          if (kind === "utf8") {
            await select(page, "#sp-data-type", "HTML");
            await page.locator("#sp-value").fill("ữ".repeat(35000));
          } else {
            await select(
              page,
              "#sp-data-type",
              kind === "image" ? "Hình ảnh" : "Tệp",
            );
            const file = {
              name: kind === "image" ? "large.png" : "large.bin",
              mimeType:
                kind === "image" ? "image/png" : "application/octet-stream",
              buffer: Buffer.alloc(kind === "combined-files" ? 45000 : 80000),
            };
            await page.locator("#sp-value-upload").setInputFiles(file);
            if (kind === "combined-files")
              await page
                .locator("#sp-default-value-upload")
                .setInputFiles(file);
          }
          await expect(
            page
              .getByRole("dialog")
              .getByRole("alert")
              .filter({ hasText: LIMIT_MESSAGE }),
          ).toBeVisible();
          await expect(
            page.getByRole("button", { name: "Tạo tham số", exact: true }),
          ).toBeDisabled();
          expect(state.writes).toHaveLength(0);
        },
      );
    }

    test("checks the serialized UTF-8 body limit for PATCH and permits a smaller retry", async ({
      page,
    }) => {
      const state = await setupApi(page);
      await openPage(page);
      await page
        .getByRole("table")
        .getByText("WELCOME_TEXT", { exact: true })
        .click();
      // JSON escaping makes this larger than 100 KiB even though the raw string is smaller.
      await page.locator("#sp-value").fill('"'.repeat(52000));
      await expect(
        page
          .getByRole("dialog")
          .getByRole("alert")
          .filter({ hasText: LIMIT_MESSAGE }),
      ).toBeVisible();
      const save = page.getByRole("button", { name: "Lưu thay đổi" });
      await expect(save).toBeDisabled();
      expect(state.writes).toHaveLength(0);
      await page.locator("#sp-value").fill("Smaller value");
      await expect(save).toBeEnabled();
      await save.click();
      await expect(page.getByRole("dialog")).toBeHidden();
      expect(state.writes).toHaveLength(1);
      expect(state.writes[0]).toMatchObject({
        method: "PATCH",
        payload: { value: "Smaller value" },
      });
    });

    test("shows a list API failure without rendering invalid data", async ({
      page,
    }) => {
      const state = await setupApi(page);
      state.failList = true;
      await page.goto("/system-parameters");
      await expect(page.getByRole("alert")).toContainText(
        "Không có quyền đọc tham số",
      );
    });

    test("excludes system parameter navigation and data for non-admin users", async ({
      page,
    }) => {
      const state = await setupApi(page, "security");
      await page.goto("/system-parameters");
      await expect(page).toHaveURL(/\/403$/);
      await expect(
        page.getByRole("heading", { name: "Cấu hình hệ thống", exact: true }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Thêm", exact: true }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Cấu hình hệ thống", exact: true }),
      ).toHaveCount(0);
      expect(state.listRequests).toBe(0);
    });

    test("preserves RFID, gate console and settings routes from main", async ({
      page,
    }) => {
      await setupApi(page);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      for (const [route, title] of [
        ["/rfid-card-manage", "Quản lý thẻ RFID"],
        ["/rfid-card-issuance", "Đợt đăng ký & cấp thẻ RFID"],
        ["/gate-monitor", "Vào/Ra bãi theo cổng"],
        ["/settings", "Cài đặt"],
      ]) {
        await page.goto(route);
        await expect(
          page.getByRole("heading", { level: 1, name: title, exact: true }),
        ).toBeVisible();
        await expect(
          page.getByText("Không tìm thấy trang", { exact: true }),
        ).toHaveCount(0);
        expect(new URL(page.url()).pathname).toBe(route);
        if (route === "/rfid-card-manage")
          await expect(
            page.getByRole("tab", { name: "Gán thẻ", exact: true }),
          ).toBeVisible();
        if (route === "/rfid-card-issuance")
          await expect(
            page.getByRole("heading", { name: "Yêu cầu cấp thẻ", exact: true }),
          ).toBeVisible();
        if (route === "/gate-monitor") {
          await expect(
            page.getByRole("heading", { name: "Vào bãi", exact: true }),
          ).toBeVisible();
          await expect(
            page.getByRole("heading", { name: "Ra bãi", exact: true }),
          ).toBeVisible();
        }
        if (route === "/settings")
          await expect(
            page.getByRole("heading", { name: "Giao diện", exact: true }),
          ).toBeVisible();
      }
      expect(errors).toEqual([]);
    });
  });
}
