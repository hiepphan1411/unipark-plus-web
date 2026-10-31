---
name: unipark-codebase
description: Quy ước code của hệ thống UniPark+ (unipark-plus-core NestJS, unipark-plus-mobile Expo/NativeWind, unipark-plus-web React + TailwindCSS v4, unipark-plus-ai-service). Đọc TRƯỚC khi thêm/sửa code trong bất kỳ thư mục nào của repo - gồm cấu trúc module, cách đặt tên, luồng xác thực, hệ theme/đa ngôn ngữ của mobile, layout AppShell + bộ token Tailwind của web, cách thêm một màn hình mới, và các lệnh kiểm tra bắt buộc chạy trước khi báo hoàn thành.
---

# Quy ước codebase UniPark+

## 1. Bản đồ repo

| Thư mục | Vai trò | Stack |
| --- | --- | --- |
| `unipark-plus-core` | Backend API chính | NestJS 11, TypeORM/Postgres, Mongo, Redis, MQTT, Swagger |
| `unipark-plus-mobile` | App sinh viên/giảng viên | Expo SDK 57, React Native 0.86, NativeWind v4, Zustand |
| `unipark-plus-web` | Web quản trị | React 19 + Vite, react-router, TailwindCSS v4, Zustand, TanStack Query |
| `unipark-plus-ai-service` | Nhận diện biển số | Python |

Không có workspace chung: **mỗi thư mục là một project npm riêng**, luôn `cd` vào đúng project
trước khi chạy lệnh.

**Node:** dự án chạy trên **Node 24 LTS** (quản lý bằng nvm4w). React Native 0.86 khai
`engines.node` là `^20.19.4 || ^22.13.0 || ^24.3.0 || >= 25.0.0` - Node 20.19.0 trở xuống sẽ
không chạy được. Đổi phiên bản bằng `nvm use 24.21.0`; nếu shell báo `node: command not found`
ngay sau khi đổi thì chạy `hash -r` để xoá cache đường dẫn của shell.

## 2. Quy ước chung cho cả repo

- **Comment viết bằng tiếng Việt**, giải thích *tại sao* chứ không mô tả lại code. Không thêm
  comment cho đoạn đã tự rõ nghĩa.
- Tên biến/hàm/class bằng tiếng Anh; chuỗi hiển thị cho người dùng bằng tiếng Việt (mobile thì
  qua i18n, xem mục 4.3).
- Không commit `.env`. Khi thêm biến môi trường mới: cập nhật `.env`, `.env.example` và
  `src/config/env.validation.ts` (core).
- Không đưa secret, token, mật khẩu vào code hay log.

## 3. Backend `unipark-plus-core`

### 3.1 Cấu trúc module

Mỗi module trong `src/modules/<tên>/` chia đúng 4 tầng:

```
data-access/   entity TypeORM + repository (chỉ truy vấn, không nghiệp vụ)
dto/           DTO request/response, có class-validator + @ApiProperty
feature/       controller + service (nghiệp vụ nằm ở service)
util/          hằng số, enum thông báo lỗi, mapper entity -> DTO
```

Quy tắc:

- **Controller không chứa nghiệp vụ** - chỉ nhận DTO, gọi service, gắn decorator Swagger.
- **Không trả entity ra ngoài**, luôn map qua `toXxxResponseDto` trong `util/*.mapper.ts`
  (không để lộ `pwdHash`, `tokenVersion`...).
- Thông báo lỗi khai trong enum `XxxErrorMessage` ở `util/*.constants.ts`, không viết chuỗi
  lỗi rải rác trong service.
- Entity giữ alias tiếng Việt theo Class Diagram (`hoTen`, `diemUyTin`, `ngaySinh`...) bằng
  getter/setter - **giữ nguyên quy ước này khi thêm cột mới**.
- Dữ liệu ngắn hạn (phiên chờ OTP, vé tạm) để trong **Redis** qua repository riêng
  (`login-session.repository.ts`, `auth-flow-session.repository.ts`), không tạo bảng Postgres.

### 3.2 Swagger

Mọi endpoint phải có `@ApiOperation({ summary, description })` và `@ApiOkResponse`/
`@ApiResponse` kèm `type`. `description` nói rõ tác dụng phụ (gửi email, thu hồi phiên,
ghi nhận thiết bị tin cậy...). Endpoint không cần đăng nhập phải gắn `@Public()`;
endpoint cần đăng nhập gắn `@ApiBearerAuth('access-token')`.

### 3.3 Xác thực

- Guard mặc định là JWT (`APP_GUARD` trong `auth.module.ts`) → mọi route **mặc định phải đăng
  nhập**, muốn mở public thì gắn `@Public()`.
- Endpoint dễ bị lạm dụng (gửi OTP, tìm tài khoản, đặt lại mật khẩu) phải gắn
  `@UseGuards(ThrottlerGuard)` + `@Throttle(...)`.
- OTP luôn đi qua `OtpService` (sinh, HMAC, đếm số lần sai) - không tự viết nhánh OTP mới.
- Thu hồi phiên luôn dùng `TokenService.invalidateAllSessions` (bump `tokenVersion`), sau đó
  đọc lại user rồi mới `issueTokenPair`, nếu không token mới sẽ bị chính lần bump đó vô hiệu.
- `deviceFingerprint` do client sinh **một lần** và lưu lại; mọi endpoint kết thúc bằng việc
  đăng nhập đều nhận thêm `deviceFingerprint`/`deviceName` để ghi nhận thiết bị tin cậy.

### 3.4 Migration

- File trong `src/database/migrations/`, đặt tên `<timestamp>-<TênViệcLàm>.ts`.
- Dev đang bật `synchronize`, nên migration phải **idempotent**: kiểm tra
  `queryRunner.hasColumn(...)` trước khi `addColumn`.
- Tên cột trong entity dùng snake_case (`date_of_birth`, `brand_name`).

### 3.5 Test

- Unit test đặt cạnh file nguồn: `*.spec.ts` trong `feature/`.
- Mock repository/service bằng `jest.Mocked<Pick<T, 'methodA' | 'methodB'>>`.
- Thêm phụ thuộc mới vào constructor của service → **phải cập nhật phần khởi tạo trong spec**
  (`new AuthService(...)` truyền đủ tham số).

### 3.6 Lệnh

```bash
cd unipark-plus-core
npx tsc --noEmit -p tsconfig.json   # bắt buộc trước khi báo xong
npx jest src/modules/<module>       # test module vừa sửa
npm run start:dev
npm run mail:test                   # kiểm tra cấu hình SMTP (xem email-smtp-setup-guide.md)
npm run migration:run
```

## 4. Mobile `unipark-plus-mobile`

### 4.1 Cấu trúc

```
src/core/config/theme/      bảng màu, store cài đặt, ThemeProvider
src/core/config/i18n.ts     hàm dịch + định dạng tiền/ngày
src/core/config/locales/    vi.json, en.json  (NGUỒN CHỮ DUY NHẤT)
src/core/navigation/        RootNavigator + khai báo kiểu tuyến
src/shared/ui/              bộ component dùng chung, export qua index.ts
src/shared/services/        gọi API (axios)
src/shared/store/           Zustand store
src/shared/utils/           tiện ích thuần (định dạng, thiết bị, lỗi API)
src/features/<tính năng>/ui/            màn hình + components riêng của màn
src/features/<tính năng>/libs/          hook dữ liệu, dữ liệu mẫu
```

### 4.2 Giao diện: NativeWind + token theme

- **Style bằng `className` (NativeWind)**, không dùng `StyleSheet.create`. Chỉ dùng prop
  `style` cho giá trị động mà Tailwind không diễn đạt được (`width: '42%'`, màu lấy từ
  `palette`, gradient của `expo-linear-gradient`).
- **Không hardcode mã màu trong className.** Dùng token đã khai trong `tailwind.config.js`:
  - màu nhấn theo theme: `bg-primary`, `text-primary`, `text-on-primary`, `text-primary-light`
  - nền/chữ hệ iOS (cố định ở mọi theme): `bg-ios-bg`, `bg-ios-card`, `text-ios-label`,
    `text-ios-secondary`, `bg-ios-separator`, `text-ios-red`, `text-ios-orange`...
  - nền tối của Liquid Glass: `bg-glass-base`, `bg-glass-deep`
- Cần màu ở dạng giá trị JS (SVG, gradient, `tintColor`) thì lấy từ
  `useTheme().palette` hoặc `IOS_COLORS`, không viết `'#059669'` trong màn hình.
- Đổi theme hoạt động nhờ `ThemeProvider` bơm CSS variable bằng `vars()` - thêm token màu mới
  thì phải khai cả ở `palettes.ts` (6 biến cho mỗi theme) và `tailwind.config.js`.
- Hai phong cách trang chủ (`hig` mặc định, `liquid-glass`) dùng **chung dữ liệu và chung bộ
  hành động** (`HomeActions` trong `features/home/ui/home.types.ts`); thêm khối mới phải thêm
  cho cả hai bản.

### 4.3 Đa ngôn ngữ - bắt buộc

- **Mọi chuỗi hiển thị cho người dùng phải đi qua `t('...')`.** Không viết chữ tiếng Việt
  trực tiếp trong JSX, kể cả trong `Alert.alert`.
- Key mới phải thêm vào **cả `vi.json` và `en.json`**, giữ nguyên cấu trúc lồng nhau.
- Nội suy dùng `{{tên}}`: `t('home.zones.openCount', { count: 3 })`.
- Tiền và ngày dùng `formatCurrency` / `formatLongDate` / `formatShortDate` của `i18n.ts`,
  không tự `toLocaleString`.
- Kiểm tra trước khi báo xong: hai file locale phải cùng số key và mọi key dùng trong code
  đều tồn tại (xem lệnh ở mục 4.6).

### 4.4 Component dùng chung

- Màn hình **chỉ import từ `@shared/ui`** (`import { Button, Group, ListRow } from '../../../shared/ui'`),
  không import thẳng từng file.
- Dùng lại primitive có sẵn thay vì dựng mới: `AuthScaffold` (khung màn xác thực), `OtpStep`
  (bước nhập OTP cho cả 3 luồng), `Group`/`ListRow`/`SectionTitle` (danh sách nhóm iOS),
  `GlassCard`/`GlassShortcut` (nền tối), `Sheet` (bảng trượt), `TextField`/`FieldGroup`/
  `ChipGroup` (nhập liệu), `VehicleForm` (form khai báo xe, dùng ở cả đăng ký và Xe của tôi).
- Component nào cần hiển thị trên nền tối thì nhận prop `onDark` thay vì tạo bản sao riêng.

### 4.5 Dữ liệu & API

- Service gọi API đặt trong `src/shared/services/`, trả về kiểu khai trong
  `src/shared/models/user.model.ts`.
- Lỗi API luôn đọc qua `getApiErrorMessage(err, language)` (xử lý sẵn mất mạng, 429, mảng
  message của class-validator).
- Endpoint cần định danh thiết bị thì service tự lấy qua `getDeviceInfo()`; màn hình không
  tự sinh fingerprint.
- Phần Backend chưa có endpoint thì để dữ liệu mẫu trong `features/<tính năng>/libs/*.demo.ts`
  kèm comment nói rõ còn thiếu API nào - **không rải số liệu giả trong JSX**.
- Chế độ `isBypassMode` (vào app không cần Backend) phải được tôn trọng: mọi hook tải dữ liệu
  đều thoát sớm khi bật cờ này.

### 4.6 Lệnh

```bash
cd unipark-plus-mobile
npx tsc --noEmit                                        # bắt buộc trước khi báo xong
npx expo export -p web --output-dir <thư mục tạm>       # bundle nhanh qua react-native-web
npx expo export -p android -p ios --output-dir <tạm>    # bundle native - bắt lỗi mà bản web che mất
npx expo-doctor                                         # kiểm tra cấu hình project
npm start
```

Kiểm tra key dịch (chạy trong `unipark-plus-mobile`):

```bash
node -e "const vi=require('./src/core/config/locales/vi.json'),en=require('./src/core/config/locales/en.json');const f=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'?f(v,p+k+'.'):[p+k]);const a=f(vi),b=f(en);console.log('vi',a.length,'en',b.length);console.log('thiếu en:',a.filter(k=>!b.includes(k)));console.log('thiếu vi:',b.filter(k=>!a.includes(k)))"
```

## 5. Web `unipark-plus-web`

### 5.1 Cấu trúc

```
src/app/App.tsx             khởi động auth + theme rồi render router
src/app/providers.tsx       QueryClientProvider + BrowserRouter
src/app/router.tsx          guard + sinh route từ SCREENS
src/app/navigation.tsx      ★ NGUỒN DUY NHẤT khai báo màn hình trong AppShell
src/shared/ui/layout/       AppShell, PillNav, NavMenu, CommandBar, CommandPalette,
                            Panel, ShellButton, Icon  (export qua index.ts)
src/shared/ui/              Button, Input, LoadingSpinner (dùng class .btn/.input-field cũ)
src/shared/constants/       api.constants.ts (API_ENDPOINTS + ROUTES), theme.constants.ts
src/shared/store/           auth.store.ts, theme.store.ts (Zustand + persist)
src/shared/services/        gọi API qua http.service.ts (axios)
src/styles/index.css        token CSS + @theme Tailwind + class legacy
src/features/<tính năng>/ui/     màn hình
src/features/<tính năng>/libs/   hook dữ liệu (TanStack Query)
src/features/<tính năng>/constraints/  schema zod của form
```

Alias đã cấu hình ở `vite.config.ts` **và** `tsconfig.app.json`, sửa alias phải sửa cả hai:
`@/`, `@shared/`, `@features/`, `@app/`.

### 5.2 TailwindCSS - BẮT BUỘC

Web dùng **TailwindCSS v4** (plugin `@tailwindcss/vite`, không có `tailwind.config.js`,
toàn bộ cấu hình nằm trong `src/styles/index.css`).

Luật cho mọi code mới:

- **Style bằng utility class của Tailwind.** Không viết `style={{ background: '...' }}`,
  không tạo file `.css` riêng cho component, không dùng `styled-components`.
- **Không hardcode mã màu** (`#059669`, `bg-zinc-950`, `text-orange-500`) trong JSX. Luôn dùng
  token ở bảng 5.3 - đó là thứ khiến đổi theme ăn vào toàn bộ giao diện.
- Chỉ còn hai chỗ được phép dùng `style` inline:
  - giá trị thật sự động, tính bằng JS - bề rộng thanh tiến trình theo phần trăm,
    `transform` của dock, `animationDelay` xếp so le từng dòng sidebar;
  - swatch xem trước bảng màu ở `AccountPage` (phải vẽ đúng màu của theme *khác* theme đang bật).
- Nối class có điều kiện bằng `clsx` (đã cài), không nối chuỗi bằng `+`.
- Giá trị lẻ dùng cú pháp arbitrary của Tailwind (`text-[34px]`, `max-w-[1100px]`,
  `[animation-delay:80ms]`) chứ không tụt xuống inline style.
- Các màn xác thực cũ (`RegisterPage`, `ForgotPasswordPage`, `ErrorPage`) vẫn còn
  `style` inline + class `.btn`/`.card`/`.badge` trong `@layer components`. Đó là **legacy**:
  được giữ cho chạy, **không nhân bản kiểu đó sang code mới**. Khi sửa sâu một màn legacy thì
  chuyển luôn màn đó sang token.

### 5.3 Bảng token màu

Token khai trong `src/styles/index.css` theo hai lớp:

- `:root { --color-* / --up-* }` - **biến nguồn**, `theme.store.ts` ghi đè lúc runtime.
- `@theme inline { --color-<token> }` - ánh xạ biến nguồn thành utility Tailwind. Dùng `inline`
  để utility trỏ **thẳng** vào biến nguồn (`.bg-ink{background-color:var(--up-ink)}`), nhờ vậy
  đổi theme là đổi màu ngay, không rebuild.
- Tên token Tailwind cố ý **khác** tên biến nguồn (`--color-brand` ↔ `--color-primary`,
  `--color-ink` ↔ `--up-ink`) để tránh khai báo vòng `--x: var(--x)`.

| Nhóm | Utility | Dùng cho |
| --- | --- | --- |
| Nền | `bg-page` | nền toàn trang (có lưới dot phía sau) |
| | `bg-surface` | mặt thẻ/panel/nav nổi |
| | `bg-accent` | nền phụ, ô hover, chip nhạt |
| Viền | `border-subtle` | viền mặc định của thẻ, ô, divider |
| | `border-strong` | viền đậm hơn khi hover |
| Chữ | `text-main` | tiêu đề |
| | `text-body` | nội dung thường |
| | `text-muted` | chữ phụ, nhãn, hint |
| Nhấn | `bg-brand` `text-brand` | màu chính theo theme (CTA, icon nhấn) |
| | `bg-brand-dark` | trạng thái nhấn/hover của CTA |
| | `bg-brand-soft` | nền nhạt của màu chính |
| Bề mặt tối | `bg-ink` | command bar, pill đang chọn, tooltip |
| | `bg-ink-soft` | khối con bên trong nền ink |
| | `border-ink-line` | viền/divider trên nền ink |
| | `text-on-ink` | chữ/icon đặt trên nền ink |
| | `text-ink-accent` | sắc nhấn **trên** nền ink (sáng hơn brand nên luôn đủ tương phản) |
| Trạng thái | `text-success` `text-warning` `text-danger` `text-info` | cố định ở mọi theme |

Token khác: `shadow-pill` `shadow-bar` `shadow-glass` `shadow-dock` `shadow-dock-ink`
`shadow-palette` `shadow-lift` `shadow-lift-ink` `shadow-card`; easing `ease-expo`
(= `cubic-bezier(.22,1,.36,1)`, easing chuẩn của toàn bộ chuyển động trong shell);
animation `animate-pill-in` `animate-status-pulse` `animate-palette-in` `animate-sidebar-in`
`animate-row-in` `animate-dock-in` `animate-overlay-in`.

**Thêm một token màu mới phải sửa đủ 4 chỗ**, thiếu chỗ nào là theme đó vỡ:

1. `ThemeColors` trong `shared/constants/theme.constants.ts` (thêm field),
2. **cả 8 theme** trong `THEME_COLOR_MAP`,
3. `applyThemeCssVars` trong `shared/store/theme.store.ts` (thêm `setProperty`),
4. `src/styles/index.css`: giá trị mặc định trong `:root` (+ khối `html.dark`) và dòng ánh xạ
   trong `@theme inline`.

### 5.4 Layout: AppShell

Mọi màn **đã đăng nhập** chạy bên trong `AppShell` (`shared/ui/layout/AppShell.tsx`):

```
CommandBar      thanh ink sticky ở đỉnh: logo, chấm trạng thái pulse, chip màn đang mở
                (nút × đóng chip → quay về màn gần nhất trong lịch sử 8 phần tử),
                avatar, nút ⌘K
PillNav         nav pill giữa đỉnh, tab active giãn thành pill ink kèm nhãn;
                indicator trượt, điều hướng được bằng phím ← →
<Outlet />      nội dung màn, fade + translateY 500ms mỗi lần đổi route
NavMenu         dock nổi dưới đáy (icon phóng to theo khoảng cách con trỏ, tooltip trượt lên);
                nút < đổi sang sidebar kính bên trái, nút > thu về dock
CommandPalette  overlay ⌘K / Ctrl+K: lọc live, ↑↓ chọn, Enter đi, Esc đóng
```

Quy tắc khi làm việc với shell:

- **Shell không giữ state trang.** Màn đang mở suy ra từ `useLocation()`, mọi điều hướng đi qua
  `react-router` → deep-link và nút back của trình duyệt luôn đúng. Đừng thêm state "tab hiện tại".
- **Màn hình chỉ trả về phần thân.** Tiêu đề lớn, mô tả và nút hành động do shell dựng từ
  `SCREENS`; màn hình **không** tự vẽ header, không bọc `min-h-screen`, không tự đặt nền trang.
- Bọc nội dung bằng `Panel` (`shared/ui/layout`) thay vì tự viết lại class thẻ.
- Nút hành động ở header dùng `ShellButton` (`variant="surface"` hoặc `"ink"`);
  `shared/ui/Button` chỉ dành cho nút bên trong form.
- Icon trong shell dùng `Icon` của `@shared/ui/layout` (bộ path stroke đơn, ăn `currentColor`).
  Thêm icon mới = thêm một dòng vào `ICON_PATHS` trong `layout/Icon.tsx`. `lucide-react` chỉ
  còn dùng ở các màn legacy và `shared/ui/Button|Input`.
- Màn hình import từ barrel `@shared/ui/layout`, không import thẳng từng file.
- Dock và sidebar dùng **chung một danh sách item, chung `ease-expo`, chung lớp kính** - chỉ
  khác trục chuyển động. Sửa một bên thì cân nhắc bên kia.
- Bề rộng sidebar khai ở `NAV_SIDEBAR_WIDTH` (`NavMenu.tsx`) và được `AppShell` dùng làm
  `padding-left`; đổi bề rộng phải đổi đúng hằng này.
- Dưới 1024px `AppShell` tự ép về chế độ dock (sidebar chiếm hết màn hình).
- Màn giám sát phóng to toàn màn hình dùng `useFocusMode` (`shared/hooks/use-focus-mode.ts`) +
  `FocusModeButton`, `MonitorColumn` (`shared/ui/MonitorColumn.tsx`): `AppShell` ẩn khung nhưng giữ
  nguyên `<Outlet />` nên màn hình không mount lại. Fullscreen bật trên `<html>` để popup qua portal
  vẫn hiện; `useFocusMode` tự thoát khi rời màn.
- Nền mặc định là ảnh `DEFAULT_BACKGROUND_IMAGE`, độ phủ 60% (`background.constants.ts`). Trên nền
  ảnh bề mặt là kính trong suốt: chữ đặt thẳng trên ảnh (không nằm trong thẻ) phải có mặt thẻ riêng
  hoặc dùng `text-main`/`text-muted`, đừng dùng nền màu nhạt `bg-*/10` vì không đủ tương phản.

### 5.5 Thêm một màn hình mới

Chỉ 3 bước, **không đụng vào `router.tsx`**:

1. **Route** - thêm hằng vào `ROUTES` trong `shared/constants/api.constants.ts`:

```ts
ZONE_DETAIL: '/zone',
```

2. **Màn hình** - tạo `src/features/<tính năng>/ui/<Tên>Page.tsx`, chỉ trả về phần thân:

```tsx
export function ZoneDetailPage() {
  return (
    <div className="flex flex-col gap-5">
      <Panel title="Chỗ trống theo tầng" icon="chart">…</Panel>
    </div>
  );
}
```

3. **Khai báo** - thêm một phần tử vào `SCREENS` trong `src/app/navigation.tsx`:

```tsx
{
  id: 'zone',                  // khoá nội bộ của nav + bảng lệnh, không phải route
  path: ROUTES.ZONE_DETAIL,
  label: 'Khu vực',            // nhãn ngắn trên nav + chip command bar
  title: 'Chi tiết khu vực',   // tiêu đề lớn đầu trang
  subtitle: 'Chỗ trống từng tầng theo thời gian thực.',
  icon: 'pin',                 // icon trên PillNav (key của ICON_PATHS)
  dockIcon: 'chart',           // tuỳ chọn: icon khác cho dock, mặc định lấy theo icon
  inPill: true,                // hiện trên nav giữa đỉnh
  inDock: true,                // hiện trên dock/sidebar
  badge: true,                 // tuỳ chọn: chấm nhỏ báo nội dung mới
  element: <ZoneDetailPage />,
  actions: <ShellButton icon="plus" variant="ink">Thêm khu</ShellButton>, // tuỳ chọn
}
```

Router, PillNav, dock/sidebar, tiêu đề trang và bảng lệnh ⌘K tự cập nhật theo.

Lưu ý khi khai:

- Thứ tự phần tử trong `SCREENS` = thứ tự hiển thị trên nav.
- **PillNav chỉ đẹp với tối đa 5-6 mục** (nav pill nằm ngang, mục active còn giãn thêm để hiện
  nhãn). Mục thứ 7 trở đi để `inDock` thôi.
- Dock hợp lý ở khoảng 8 mục; đông hơn thì dồn vào sidebar hoặc gom nhóm.
- Màn không gắn `inPill` lẫn `inDock` vẫn có route và vẫn vào được bằng ⌘K - hợp cho màn chi
  tiết mở từ trong trang khác.
- Màn nào Backend chưa có endpoint thì dùng `ComingSoonPage`
  (`features/shell/ui/ComingSoonPage.tsx`) và liệt kê endpoint còn thiếu ở prop `pendingApis` -
  **không rải số liệu giả trong JSX**. Số liệu mẫu tạm thời phải có comment `TODO:` nói rõ
  endpoint cần thay thế.
- Màn công khai (chưa đăng nhập) thì **không** khai vào `SCREENS`; thêm thẳng `<Route>` vào
  nhánh `PublicOnlyRoute` của `router.tsx` như `LoginPage`.

### 5.6 Bố cục màn hình & responsive

- Vùng nội dung rộng tối đa `1100px`, shell đã lo canh giữa và padding - màn hình **không** tự
  đặt `max-w` cho cả trang (trừ form hẹp: `mx-auto max-w-3xl`).
- Bố cục nhiều cột luôn khai kèm mốc: `grid gap-5 md:grid-cols-3`,
  `lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]` - mặc định phải là **một cột**.
- Ô co giãn phải có `min-w-0` (hoặc `minmax(0,1fr)` trong grid) thì `truncate` mới ăn.
- Shell chừa sẵn `pb-[200px]` cho dock - **không** đặt phần tử `fixed` ở đáy trang.
- Tầng z-index đang dùng: dock `z-30`, sidebar `z-35`, command bar `z-40`, palette `z-60`.
  Popup mới phải nằm trong các khoảng trống giữa các mốc này.
- Chuyển động dùng `ease-expo` + `duration-300/500`; đổi easing sẽ lệch với phần còn lại của shell.

### 5.7 Dữ liệu & API

- Gọi API qua service trong `shared/services/` (dùng `http.service.ts`, đã gắn interceptor
  refresh token), không gọi `axios` thẳng trong màn hình.
- Đọc dữ liệu bằng TanStack Query trong `features/<tính năng>/libs/use-*.ts`; component chỉ
  nhận kết quả đã xử lý.
- Lỗi API đọc qua `getApiErrorMessage` (`shared/utils/api-error.utils.ts`).
- Form dùng `react-hook-form` + schema zod trong `features/<tính năng>/constraints/*.schema.ts`.
- Endpoint mới phải thêm vào `API_ENDPOINTS` (`shared/constants/api.constants.ts`), không viết
  chuỗi URL rải rác.

### 5.8 Lệnh

```bash
cd unipark-plus-web
npx tsc --noEmit -p tsconfig.app.json   # bắt buộc trước khi báo xong
npm run build                           # bắt lỗi Tailwind/bundler mà tsc không thấy
npm run lint                            # oxlint
npm run dev                             # http://localhost:5173
npm run dev:iot                         # màn giả lập IoT, cổng 5174
```

Kiểm tra nhanh token Tailwind đã sinh đúng sau khi sửa `index.css`:

```bash
cd unipark-plus-web && npm run build && grep -o '\.bg-ink{[^}]*}' dist/assets/index-*.css
# kỳ vọng: .bg-ink{background-color:var(--up-ink)}  → utility trỏ thẳng vào biến nguồn
```

## 6. Luồng xác thực đầu-cuối (đang dùng ở mobile)

| Bước | Endpoint | Ghi chú |
| --- | --- | --- |
| Đăng nhập | `POST /auth/login` | Trả `SUCCESS` hoặc `NEW_DEVICE_OTP_REQUIRED` + `loginSessionId` |
| OTP thiết bị mới | `POST /auth/login/verify-device-otp` | Trả token, ghi thiết bị vào danh sách tin cậy |
| Quên MK – tìm tài khoản | `POST /auth/account-lookup` | Trả `accountRef` tạm 15 phút, email đã che |
| Quên MK – gửi OTP | `POST /auth/password-reset/send-otp` | Nhận `accountRef` |
| Quên MK – đổi & đăng nhập | `POST /auth/password-reset/complete` | Thu hồi phiên cũ, tin cậy thiết bị, trả token |
| Đăng ký – thông tin | `POST /auth/registration/start` | Tạo hồ sơ chưa xác thực, gửi OTP |
| Đăng ký – OTP | `POST /auth/registration/verify-otp` | Trả `registrationToken` 15 phút |
| Đăng ký – đặt mật khẩu | `POST /auth/registration/complete` | Trả token, tin cậy thiết bị |
| Khai báo xe | `POST /vehicle-checkin/vehicles` | Bước 3 của đăng ký, có thể bỏ qua |
| Gói dịch vụ | `GET /payment/packages` | Bước 4 của đăng ký |

Trên mobile, luồng đăng ký nhận phiên bằng `applySession(session, false)` để **chưa** bật
`isAuthenticated` - nếu bật ngay, `RootNavigator` đổi stack và cắt mất bước khai xe/mua gói.
Phiên chỉ được kích hoạt bằng `activateSession()` ở màn chào mừng cuối luồng.

## 6b. Khi nâng Expo SDK

- **Không ghim `sdkVersion` trong `app.json`** - Expo suy ra từ gói `expo` đã cài; ghim cứng sẽ
  khiến `expo install --fix` cài nhầm phiên bản của SDK cũ.
- Thứ tự chuẩn: `npm install expo@^<major>` → `npx expo install --fix` → `npx expo-doctor` →
  `npx tsc --noEmit` → bundle cả 3 nền tảng (xem mục 4.6).
- Gỡ gói không còn dùng trước khi nâng - mỗi gói thừa là một ràng buộc peer phải thoả.
- Từ SDK 55 trở đi Expo đánh số lại toàn bộ gói `expo-*` theo số SDK (`expo-blur@57.x` chứ
  không còn `15.x`); đừng tự sửa tay, để `expo install --fix` làm.
- `splash` và `android.usesCleartextTraffic` đã bị bỏ khỏi schema app.json, nay khai qua plugin
  `expo-splash-screen` và `expo-build-properties`.

## 7. Trước khi báo hoàn thành

1. `npx tsc --noEmit` ở mọi project đã sửa - phải sạch lỗi (web dùng `-p tsconfig.app.json`).
2. `npx jest <module>` nếu sửa backend.
3. `npx expo export -p web` nếu sửa mobile; thêm `-p android -p ios` khi động vào gói native
   (bắt lỗi bundler/NativeWind mà tsc không thấy).
4. `npm run build` nếu sửa web (bắt lỗi Tailwind/bundler mà tsc không thấy).
5. Nếu thêm chuỗi hiển thị ở mobile: chạy lệnh kiểm tra key dịch ở mục 4.6.
6. Nếu thêm màn web: xác nhận màn hiện đúng trên PillNav/dock, ⌘K tìm ra, và không tự vẽ header.
7. Nếu thêm token màu web: đã sửa đủ 4 chỗ ở mục 5.3 và thử đổi qua vài theme.
8. Nếu thêm cột DB: có migration idempotent + cập nhật entity, DTO, mapper và spec.
