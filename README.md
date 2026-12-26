# DR MAYDAY: app di động (Bác sĩ, Bệnh nhân, Quản trị)

App Expo / React Native cho Bệnh viện Da liễu Trung ương, tập trung vào **mày đay và phù mạch**. Một app duy nhất có ba vai trò, mỗi vai trò có nhóm màn riêng:

| Vai trò | Vào từ đâu | Phạm vi |
|---|---|---|
| **Bác sĩ** | `/login` (tab "Bác sĩ") | Việc cần làm, bệnh nhân, bệnh án nhiều bước, xét nghiệm và ảnh, thông báo, cá nhân |
| **Bệnh nhân** | Màn chào `/welcome` rồi sàng lọc, hoặc `/phone-login` (tab "Bệnh nhân") | Sàng lọc báo động đỏ, đăng nhập SĐT + OTP, khai báo ban đầu, Hôm nay, nhật ký UAS7 / AAS7, hồ sơ, thông báo, khai báo bệnh án nhánh A và B |
| **Quản trị (admin)** | `/admin/login` (không có tab trên màn đăng nhập chung) | Tổng quan, nhật ký, người dùng, template, quy tắc, HIS, xuất dữ liệu |

> **Quan trọng:** backend (Spring Boot) nằm ở `backend/` và đang được nối dần vào app. Khi chưa đặt `EXPO_PUBLIC_API_URL`, toàn bộ dữ liệu là **dữ liệu giả (mock)** trong `src/*/api/`, tên và số liệu là hư cấu. Khi đã đặt, phần đã nối (hiện là đăng nhập, quên/đổi mật khẩu, đăng xuất, giữ phiên) gọi backend thật, phần còn lại vẫn dùng mock. Không dùng dữ liệu thật.

## Yêu cầu

- **Node.js**: dự án được dựng và chạy bằng Node **24.10.0**. [Chưa kiểm] các phiên bản Node khác; nếu gặp lỗi lạ hãy thử đúng bản này.
- **npm** (đi kèm Node). Repo dùng `package-lock.json`.
- Một trong các cách chạy app:
  - **Expo Go** trên điện thoại (cùng Wi-Fi với máy tính), hoặc
  - **Android Emulator** (Android Studio, tạo một AVD), hoặc
  - iOS Simulator (chỉ trên macOS).
- Expo Go phải hỗ trợ **Expo SDK 58**. Trên iPhone, Expo Go cần đăng nhập tài khoản Expo (xem mục Xử lý sự cố).

## Cài đặt

```bash
npm install
```

Các thư viện chính (có sẵn trong `package.json`, `npm install` tự cài, không cần cài tay):

| Thư viện | Phiên bản | Dùng cho |
|---|---|---|
| `expo` | ~58.0.14 | Nền Expo SDK 58 |
| `react` / `react-native` | 19.3.0 / 0.88.0 | UI |
| `expo-router` | ~58.0.23 | Điều hướng theo file (`src/app/`), typed routes |
| `react-native-reanimated` | 4.7.1 | Hình động (hình minh hoạ, đổi vai trò đăng nhập) |
| `react-native-svg` | (theo `package.json`) | Hình minh hoạ và icon |
| `expo-secure-store` | ~58.0.3 | Lưu phiên khi chọn "Ghi nhớ đăng nhập" |
| `expo-image-picker` | ~58.0.10 | Chụp ảnh hoặc chọn từ thư viện |
| `@react-native-community/datetimepicker` | 9.2.1 | Chọn ngày (khai báo bệnh án) |
| `expo-network` | ~58.0.6 | Phát hiện mất mạng (BN-04, BN-72) |

Nếu thêm thư viện có phần native, dùng `npx expo install <tên>` (không dùng `npm install <tên>`) để Expo chọn đúng phiên bản. Expo Go chỉ chứa sẵn một số module native; thư viện ngoài danh sách đó cần development build (`npx expo run:android`).

## Chạy app

```bash
npx expo start
```

Sau đó:

- **Android Emulator:** mở emulator rồi nhấn `a` trong terminal (hoặc `npm run android`).
- **Điện thoại thật:** mở Expo Go, quét mã QR; hoặc chọn *Enter URL manually* và nhập `exp://<IP máy tính>:8081`.
- Nếu app hiển thị bản cũ hoặc lỗi lạ sau khi đổi code: `npx expo start --clear` (xoá bộ đệm Metro).

Kiểm tra trước khi gửi code:

```bash
npx tsc --noEmit        # kiểm tra kiểu, phải thoát mã 0
npx expo lint           # lint, phải thoát mã 0
```

Dự án **chưa có test runner**.

### Cấu hình (tuỳ chọn)

Sao chép `.env.example` thành `.env` nếu muốn trỏ tới backend thật qua `EXPO_PUBLIC_API_URL`. **Để trống** thì app dùng dữ liệu giả. Không để bí mật trong biến `EXPO_PUBLIC_*` vì chúng đọc được bên trong app.

**Chọn máy chủ nhanh (nhánh `huylg5105`)**: thay vì ghi cả địa chỉ vào `EXPO_PUBLIC_API_URL`, đặt `EXPO_PUBLIC_API_TARGET=local|vps` cùng `EXPO_PUBLIC_API_URL_LOCAL` (mặc định `http://localhost:8080`, Android tự đổi `localhost` thành `10.0.2.2`) hoặc `EXPO_PUBLIC_API_URL_VPS` (máy chủ của nhóm: `http://160.191.46.107:8090`, Swagger ở `/swagger-ui/index.html`). Khi `EXPO_PUBLIC_API_TARGET` được đặt, nó thắng `EXPO_PUBLIC_API_URL` và `/api/v1` được tự thêm (`src/shared/api/config.ts`, đọc trong `getApiBaseUrl()`). Thư mục `backend/` **không được sửa** (chỉ chép đè bản mới từ `github.com/anhhoangtrung05/DrMayDayBackend` rồi áp `docs/tasks/backend-fixes.patch`, giữ `docker-compose.yml` và `.env.example`); FE sửa, thêm, bớt màn cho khớp API của backend. Trang `/dev/live` đăng nhập nhanh bằng tài khoản seed của backend khi cần thử. Nếu Expo Go trên Android Emulator không tới được `10.0.2.2` (app treo ở "Đang đăng nhập..." dù backend chạy, lỗi `failed to connect to /10.0.2.2`), chạy `adb reverse tcp:8081 tcp:8081` và `adb reverse tcp:8080 tcp:8080`, mở app bằng `exp://localhost:8081`, và đặt `EXPO_PUBLIC_API_ANDROID_REVERSE=1` trong `.env` để app giữ `localhost` thay vì đổi sang `10.0.2.2`.

**Màn Cá nhân đã nối đủ API `profile`**: `GET/PUT /profile/person`, `/profile/patient`, `/profile/employee` và `GET /branches` có ở các màn sửa thông tin cá nhân, thông tin hành chính y tế (bệnh nhân) và chi nhánh công tác (`src/shared/pages/profile/`, dùng chung cho bác sĩ, bệnh nhân, admin; gọi qua `src/shared/api/profile.ts` trên cùng client `client.ts`). Hai lỗi của backend (không phải của FE): `GET /roles` và `GET /branches` trả 500 nếu không có từ khoá, nên màn chi nhánh chỉ liệt kê sau khi gõ từ khoá; `date_of_birth` được trả về chỉ gồm năm, còn PUT nhận `YYYY-MM-DD`.

### Chạy với backend thật

Cần Docker Desktop đang chạy. Lần đầu build mất vài phút.

```bash
cd backend && docker compose up -d --build && cd ..   # Postgres, Redis, MinIO và API ở cổng 8080
npm run backend:seed                                   # thêm tài khoản bác sĩ và admin của README (chạy lại không sao)
npm run backend:seed:bulk                              # tuỳ chọn: 31 bệnh nhân giả có hồ sơ, phiên khám, nhật ký, đơn thuốc
```

Rồi đặt trong `.env` (có tiền tố `/api/v1`), và khởi động lại Metro:

| Chạy app trên | `EXPO_PUBLIC_API_URL` |
|---|---|
| Android Emulator | `http://10.0.2.2:8080/api/v1` |
| Điện thoại thật (cùng Wi-Fi) | `http://<IP LAN của máy tính>:8080/api/v1` |
| Web (`npm run web`) | `http://localhost:8080/api/v1` |

Mỗi lần pull có thay đổi ở `backend/` thì chạy lại `docker compose up -d --build`. Bảng mới được thêm tự động (Flyway), dữ liệu cũ giữ nguyên.

Tài khoản khi chạy với backend:

| Vai trò | Đăng nhập | Mật khẩu | Nguồn |
|---|---|---|---|
| Bác sĩ | `bacsi@mayday.example` | `Demo@2026` | `scripts/dev-seed.sql` |
| Admin | `tran.thu.ha` | `Admin@2026` | `scripts/dev-seed.sql` (không có bước 2FA: backend không hỗ trợ) |
| Admin | `0900000001` | `Admin@123` | Backend tự tạo khi khởi động |
| Bệnh nhân | `0912345678` | `Patient@123` | Backend tự tạo khi khởi động |

### Lớp gọi API

- `src/shared/api/client.ts`: fetch chung (baseURL từ `.env`, gắn token, đọc envelope `BaseResponse`, tự refresh token khi hết hạn, mở màn hết phiên).
- `src/shared/api/generated/`: `openapi.json` lấy từ backend và `schema.ts` (type của mọi request/response) sinh ra từ nó. **Không sửa tay.**
- `src/shared/api/services/`: mỗi endpoint của backend là một hàm (sinh ra, **không sửa tay**), comment ghi mã API trong sheet. `tsc` báo lỗi nếu gọi sai path, method, tham số hoặc body.
- `src/<vai trò>/api/`: nơi màn hình gọi tới. Giữ mock khi chưa có URL, gọi `services` khi có, và đổi tên trường snake_case của backend sang type của app.

Xem một API nhận gì và trả gì mà không phải đọc cả `schema.ts`: `npm run -s api:show -- PROFILE_PERSON_GET`. Tham số nhận mã API, tên hàm, path, tên DTO hoặc một từ khoá.

Việc còn lại của quá trình nối backend, chia theo task cho từng người: [docs/tasks/README.md](docs/tasks/README.md).

Khi backend đổi API: chạy backend rồi `npm run api:fetch && npm run api:types`, sau đó `npx tsc --noEmit` để xem chỗ nào phải sửa. API Design là chuẩn: phần design có mà backend chưa có nằm trong `scripts/api/design-overlay.json`, được ghép vào khi chạy `npm run api:types`. Đối chiếu sheet đặc tả với backend: `python scripts/api/check-spec.py "API Design - IT4788.xlsx"` (cần `pip install openpyxl`; ghi báo cáo vào `.planning/api-contract-check.md`).

## Tài khoản và mã giả lập

Tất cả là dữ liệu hư cấu để chạy thử (`.example` là tên miền dành riêng, không có người dùng thật). Mật khẩu và mã nằm sẵn trong `src/doctor/api/auth.ts`, `src/patient/api/auth.ts`, `src/admin/api/auth.ts`, `src/patient/api/intake.ts`.

### Bác sĩ

Đăng nhập ở `/login`, tab **Bác sĩ**.

| Mục | Giá trị |
|---|---|
| Tên đăng nhập | `bacsi@mayday.example` (dữ liệu giả; với BE thật dùng username hoặc số điện thoại) |
| Mật khẩu | `Demo@2026` |
| Kết quả | Vào 2 tab (Bệnh nhân, Cá nhân); worklist và thông báo đã bỏ vì backend không có API |
| Giả lập mất mạng | email `matmang@mayday.example` (mật khẩu bất kỳ) |
| Giả lập tài khoản bị khoá | email `khoa@mayday.example` (mật khẩu bất kỳ) |
| Sai mật khẩu | Hiện màn lỗi "còn 3 lần thử" (số đếm là giả) |
| Quên mật khẩu, mã xác minh | `482716` |

### Bệnh nhân

Đăng nhập ở tab **Bệnh nhân** của màn đăng nhập (`/phone-login`).

| Mục | Giá trị |
|---|---|
| Số điện thoại | Bất kỳ số hợp lệ, ví dụ `0912345678` |
| Mật khẩu | `Benhnhan@2026` (khi chưa cấu hình `EXPO_PUBLIC_API_URL`; mật khẩu khác báo sai) |
| Giả lập mất mạng khi đăng nhập | số `0000000000` |
| Mã bệnh nhân HIS để tra khi khai báo ban đầu (BN-10) | `DL-2026-04127` (điền sẵn họ tên, năm sinh... từ HIS giả) |
| Số điện thoại đã có hồ sơ (hiện màn BN-12 khi nhập ở BN-11) | `0912345678` |

### Quản trị (admin)

Vào thẳng route `/admin/login` (mở bằng deep link, ví dụ `exp://<IP>:8081/--/admin/login`, hoặc từ `/dev/admin`). Màn đăng nhập chung không có lối vào admin.

| Mục | Giá trị |
|---|---|
| Tên đăng nhập | `tran.thu.ha` |
| Mật khẩu | `Admin@2026` |
| Mã xác thực 2 bước | `246810` (chỉ với dữ liệu giả; với backend thì vào thẳng, vì backend không có 2FA) |
| Giả lập mất mạng | tên đăng nhập `matmang.admin` |
| Giả lập tài khoản bị khoá | tên đăng nhập `khoa.admin` |

Phiên admin chỉ lưu trong bộ nhớ, thoát app là mất.

## Các trang kiểm thử (chỉ dùng khi phát triển)

Thư mục `src/app/dev/` chứa các trang công cụ, **không phải sản phẩm** (ví dụ `/dev/patient` tự chuyển hướng khi không ở chế độ phát triển). Mở bằng đường dẫn `/dev/...`:

| Trang | Dùng để |
|---|---|
| `/dev/patient` | Mở nhanh các màn bệnh nhân; bật kịch bản Hồ sơ trống / lỗi tải, lưu lỗi, xung đột (BN-75), tải ảnh lỗi (BN-73) |
| `/dev/admin` | Mở nhanh các màn admin; bật kịch bản trống / lỗi tải, thao tác đang xử lý |
| `/dev/auth`, `/dev/worklist`, `/dev/patients`, `/dev/records`, `/dev/profile`, `/dev/sync`... | Công cụ của phía bác sĩ |

## Cấu trúc thư mục

```
src/
  app/                 Bảng URL của expo-router: _layout.tsx và các file 1 dòng trỏ tới src/<vai trò>/pages/
    (doctor)/          Bác sĩ: (auth), (tabs), worklist, patient, record, account, notification
    (patient)/         Bệnh nhân: đăng nhập OTP, khai báo, tab Hôm nay..., record (khai báo bệnh án)
    admin/             Quản trị (URL bắt đầu bằng /admin)
    dev/               Trang công cụ phát triển
  doctor/              Mọi thứ của bác sĩ, ngoài màn hình
    pages/             Nội dung các màn hình bác sĩ
    components/        Thành phần giao diện
    api/               Dữ liệu giả (worklist, patients, records, ...)
  patient/             Mọi thứ của bệnh nhân, ngoài màn hình
    pages/             Nội dung các màn hình bệnh nhân
    components/        Thành phần giao diện
    api/               Dữ liệu giả (auth, home, intake, record)
    logic/             Không phải giao diện: tính UAS7, nguy cơ, sàng lọc, bản nháp, khai báo bệnh án (record/)
  admin/               Mọi thứ của quản trị, ngoài màn hình
    pages/             Nội dung các màn hình quản trị
    components/        Thành phần giao diện
    api/               Dữ liệu giả (auth, users, audit, ...)
    logic/             Không phải giao diện: thử lại, che PII, kiểm tra tài khoản, hook tải dữ liệu, cổng phiên
  shared/              Dùng chung từ hai vai trò trở lên
    components/        ui, icons, auth (màn đăng nhập chung), tab-bar, themed-*
    api/               client.ts (gọi HTTP), typed.ts, generated/ và services/ (sinh từ OpenAPI của backend)
    auth/              Phiên đăng nhập (SecureStore), vai trò doctor / patient / admin
    hooks/, constants/ Hook dùng chung; theme (màu, font, khoảng cách)
  routes.ts            Danh sách mọi URL của 3 vai trò
```

Quy ước: đường dẫn file trong `src/app/` quyết định URL, nội dung màn hình và mọi thứ khác nằm trong thư mục của vai trò (`doctor`, `patient`, `admin`) hoặc `shared`. Import dùng bí danh `@/` (ví dụ `@/patient/logic/uas7`). Nhóm `(doctor)` và `(patient)` trong ngoặc **không thêm tiền tố URL** (ví dụ `/worklist`, `/today`), còn `admin/` là thư mục thật nên URL có tiền tố `/admin`. Mỗi vai trò có README riêng liệt kê màn nào ở đâu và URL tương ứng: `src/doctor/README.md`, `src/patient/README.md`, `src/admin/README.md`. Danh sách URL nằm ở `src/routes.ts`. Thêm màn mới: viết nội dung ở `src/<vai trò>/pages/`, rồi tạo file 1 dòng `export { default } from '@/<vai trò>/pages/...';` đúng đường dẫn URL trong `src/app/`. Màu, font, khoảng cách lấy từ `src/shared/constants/theme.ts`, không viết mã hex rải rác. Route có kiểu (`typedRoutes`): thêm file route mới thì cần sinh lại `.expo/types/router.d.ts` bằng cách chạy `npx expo start` một lần, nếu không `tsc` sẽ báo route không tồn tại.
## Xử lý sự cố

- **Màn hình hiện bản cũ / code mới không có tác dụng:** `npx expo start --clear`, đóng hẳn Expo Go rồi mở lại.
- **iPhone báo "You need to be signed in to Expo Go and Expo CLI":** chạy `npx expo login` trong cửa sổ terminal của bạn (cần nhập email và mật khẩu Expo), đăng nhập cùng tài khoản trong Expo Go.
- **Điện thoại không kết nối được tới máy tính:** máy tính và điện thoại phải cùng Wi-Fi; [chưa kiểm] Tường lửa Windows có thể chặn cổng 8081.
- **Expo Go trên emulator báo "Failed to download remote update" dù Metro đang chạy (dùng `adb reverse`):** `expo start --localhost` có thể chỉ lắng nghe IPv6 (`::1`), còn `adb reverse` nối tới `127.0.0.1` nên không tới được Metro. Kiểm tra bằng `Invoke-WebRequest http://127.0.0.1:8081/status`; nếu lỗi, chạy `REACT_NATIVE_PACKAGER_HOSTNAME=localhost npx expo start --lan --port 8081` (PowerShell: `$env:REACT_NATIVE_PACKAGER_HOSTNAME='localhost'`), rồi mở `exp://localhost:8081/--/login`. [Inference] nguyên nhân do cách Node phân giải `localhost`; cách chữa đã thử và chạy được.
- **Android Emulator rất chậm / hộp thoại "System UI isn't responding":** chọn *Wait*; [Inference] máy cần nhiều RAM trống (máy dựng dự án này bị thiếu RAM khi chạy emulator cùng Metro).
- **Gõ tiếng Việt bằng Unikey/EVKey vào cửa sổ Android Emulator bị nuốt chữ:** [Inference] do emulator làm rơi phím xoá lùi mà bộ gõ gửi; thử Gboard (Telex) trên bàn phím ảo của emulator hoặc điện thoại thật.
- **Khi bàn phím mở, màn đăng nhập mất hình minh hoạ:** hình chỉ ẩn khi bàn phím chiếm hơn 20% chiều cao màn hình (`login-shell.tsx`, `admin/pages/auth/login.tsx`); bàn phím máy tính trên emulator không làm ẩn hình.
- **Nhãn "Đang xử lý" hiện thành "Đang xử" (từ cuối bị cắt) trên Android Emulator:** chưa tìm ra nguyên nhân. Đã thử đổi độ đậm 600 sang 700 trong `ThemedText` (nút "Xoá hồ sơ" hết cắt ở một lần chạy) và chờ font tải xong (không có tác dụng, đã bỏ).
- **Chữ cuối của nhãn bị cắt trên Android** (ví dụ "Trên 24 giờ" thành "Trên 24"): đã sửa ở nhiều nút; nếu gặp ở chỗ khác, thêm `alignItems: 'stretch'` cho khung chứa và `textAlign: 'center'` cho chữ.

## Trạng thái hiện tại và giới hạn

- **Nhóm màn backend không có API (admin: tổng quan, chất lượng, an toàn, CDSS, bất thường, nhật ký, template, quy tắc, HIS, xuất dữ liệu, tuân thủ, nhập CSV, duyệt tài khoản, nghiên cứu viên, thiết bị, bảo mật; bác sĩ: worklist, thông báo, mẫu bệnh án, xung đột đồng bộ; bệnh nhân: cài đặt thông báo) vẫn nằm trong mã nhưng chạy bằng dữ liệu giả**: đã khôi phục để đó, chờ quyết định giữ hay bỏ (đối chiếu `openapi.json`: backend chưa có path nào cho các nhóm này). Tab bác sĩ (theo `window_navigation_new.html`, mục D1): "Hồ sơ" (danh sách bệnh án thật kèm thẻ tổng hợp số hồ sơ chờ xử lý và đang xử lý), "Thông báo" (vẫn là dữ liệu giả: backend chưa có API, gọi `/notifications` trả 500) và "Tài khoản". Tab "Bệnh nhân" không có trong thiết kế nên không còn trên thanh tab.
- **Không làm app điều dưỡng**: nhóm chốt 2026-12-21, chỉ tập trung bác sĩ và bệnh nhân (cùng admin). Đã xoá `src/nurse/` và các màn `/nurse/*`. Tài khoản `dieu_duong` đăng nhập thì vào app bác sĩ, và backend không cho đọc hồ sơ (1003).
- **Dữ liệu giả ở phần còn lại**: các màn chưa nối vẫn dùng mock. Chưa thử trên emulator các màn Cá nhân mới và ba màn `person`, `medical`, `employee` (đã gọi thử API thật bằng script, xem lịch sử commit).
- **Đang nối backend dần dần**: đã nối và thử với backend chạy local: đăng nhập 3 vai trò, quên/đặt lại/đổi mật khẩu, đăng xuất, refresh token, giữ phiên khi mở lại app. Các màn còn lại vẫn dùng mock; một số file `src/doctor/api/` còn gọi endpoint đoán từ trước khi có backend (`/worklist`, `/records`...) và sẽ được viết lại theo `services`.
Đồng bộ thiết kế phẳng sang vai trò khác (bước 3-4): các nút chọn ảnh của bệnh nhân (`intake/photos`, `lesions/photo`, nút thêm ảnh ở thư viện ảnh `record/photos`) dùng `HardButton` cạnh cứng của `shared/components/flat-records`; chip lọc dùng chung của admin (`shared/components/ui/filter-chip`) đổi sang kiểu phẳng, chọn thì tím có cạnh cứng 2 px, giữ nguyên props và chiều cao 44 px. Chưa thử trên máy.

Dữ liệu thông báo mẫu: `npm run backend:seed:notifications` thêm 7 thông báo giả (4 chưa đọc, 3 đã đọc; loại appointment, lab_result, general) cho bác sĩ `bacsi@mayday.example` và điều dưỡng `dieuduong@mayday.example`. Chạy lại không nhân đôi dữ liệu. Backend chỉ có 3 loại thông báo và không có mức khẩn, nên mọi dòng hiện là thông báo thường.

Màn Thông báo của bác sĩ (`src/doctor/components/notifications`) dùng kiểu phẳng cam-tím: chip lọc có số đếm, hai nhóm Hôm nay và Trước đó, thẻ có hình theo loại, chấm và chữ Chưa xem, nút xoá riêng, thông báo Hoàn tác. Xoá chỉ gửi `DELETE /notifications/{id}` sau 5 giây hoặc khi rời màn, vì backend không có hoàn tác. Nút Đánh dấu đã đọc gọi `PUT` đánh dấu đã đọc từng thông báo chưa xem, vì backend không có API đánh dấu tất cả. Hình đã vẽ đủ 6 loại; backend chỉ có 3 loại (lịch khám, kết quả xét nghiệm, chung) nên loại chung dùng hình lịch.

- **Bác sĩ, đợt nối hồ sơ (2026-12-14):** (1) "Hồ sơ mới" (`medical-record/new`, D2) đã dựng đủ: nhận mã bệnh nhân từ màn BS-23 hoặc nhập tay (backend không cho bác sĩ tìm bệnh nhân), gợi ý loại CAP/MAN theo ngưỡng 6 tuần khởi phát, gọi `POST /patients/{id}/medical-records`, báo rõ khi bệnh nhân đã có hồ sơ đang mở. (2) Luồng cũ `record/*` (16 trang) đã **comment toàn bộ** và để màn trống; route file trong `src/app/(doctor)/record/**` vẫn còn, dùng luồng `medical-record/*` theo backend. (3) Danh sách hồ sơ dùng thẻ `RecordCard` gốc (mở rộng để nhận tag loại và trạng thái); `RecordRow` đã xoá. (4) Màn hồ sơ bệnh nhân BS-23 **đã bỏ** (comment, màn trống) theo yêu cầu; thẻ bệnh nhân của nó (tên, mã BN, loại bệnh, hình minh hoạ) nay nằm ở đầu màn chi tiết hồ sơ D3 cùng tiêu đề "Hồ sơ bệnh nhân". Tên lấy từ màn danh sách, hoặc từ danh sách hồ sơ của bệnh nhân khi mở D3 bằng liên kết; giới tính, tuổi, BHYT, SĐT bác sĩ không đọc được nên không hiện. Tab "Bệnh án lâm sàng" của D3 bung các thẻ (chẩn đoán, nhiễm trùng, tiền sử, dị ứng...) ngay trong trang, mỗi thẻ lưu riêng; màn D4 riêng đã bỏ (comment). Tab "Diễn biến tại nhà" bung UAS7 (biểu đồ, từng tuần) và tổn thương (đợt, vị trí, ảnh mốc) ngay trong tab, tải khi mở lần đầu; BS-24 và BS-25 không còn là màn riêng (comment). Giao diện D3 (2026-12-15): thẻ bệnh nhân, rồi tấm nền trắng bo góc chứa 5 tab; gạch chân trượt theo tab, nội dung trượt vào từ phía tab nằm (Reanimated, chỉ có hiệu ứng vào); thẻ trắng có bóng nhẹ và ô biểu tượng màu tím, cam, xanh ngọc, xanh lá. Tab "Phiên khám" (D5/D6/D6g) liệt kê các lần khám của hồ sơ, mỗi lần bung tại chỗ với tóm tắt, dấu hiệu sinh tồn, cận lâm sàng và số tổn thương, kèm đơn thuốc của hồ sơ (`src/doctor/api/exams.ts`; chỉ đọc vì `POST /exams` và `POST /prescriptions` đang lỗi ở backend). Tab "Tệp" (D8) liệt kê tệp đính kèm và có nút "Thêm ảnh" (tờ trượt: chụp hoặc chọn ảnh, chọn loại, ghi chú; gọi `POST /attachments`, bác sĩ được đính vào mọi hồ sơ; cần MinIO chạy: `docker start drmayday-minio`); chạm một tệp ảnh để xem lớn (khung xem toàn màn hình; liên kết ảnh của backend là liên kết MinIO sống khoảng 15 phút, nên danh sách được đọc lại khi mở). Ảnh mốc tổn thương trong "Diễn biến tại nhà" cũng hiện ảnh thật và chạm để xem lớn. Trên emulator cần `adb reverse tcp:9000 tcp:9000` để tải ảnh (MinIO ở `localhost:9000`); `scripts/dev-seed-clinical.sql` chỉ ghi dòng database, ảnh mẫu thật phải được tải lên MinIO qua `POST /attachments`. Thẻ Nhật ký UAS7 của "Diễn biến tại nhà" lấy thêm `GET /patients/{id}/uas7-cycles`: mỗi tuần hiện khoảng ngày của chu kỳ và trạng thái (Đang theo dõi, Hoàn thành, Đã huỷ), số ngày hợp lệ lấy từ `eligible_day_count`. Các màn phiên khám của làn K (D6 và các phần con) dùng cùng tấm nền trắng bo góc, thẻ trắng bóng nhẹ và ô biểu tượng màu như D3 (`exam-sheet.tsx`). Tab "Thông báo" (BS-50) bác sĩ nay chỉ dùng API thật (`GET /notifications`, `PUT /notifications/{id}/read`, `DELETE /notifications/{id}` qua nút "Xoá" ở mỗi dòng); dữ liệu giả và màn `/dev/notifications` đã bỏ. `POST /notifications/token` chưa nối vì cần token FCM của thiết bị (app chưa có `expo-notifications`). Màn "Danh mục" (Cá nhân → Danh mục, `/account/catalogs`) đọc `GET /medicines`, `/test-types`, `/wheal-characteristics`, chia 3 chip, có ô tìm theo tên; chạm một dòng để bung chi tiết (thuốc và nghiệm pháp đọc lại bằng `GET /medicines/{id}` và `GET /test-types/{id}`, đặc điểm sẩn phù không có GET theo id); chỉ đọc vì thêm/sửa/xoá là quyền quản trị. Đơn vị của `standard_duration` backend không nêu nên app hiện số như nhận. Các màn tạo phiên khám (D5 và các phần D6a–D6g: lâm sàng, sinh tồn, tổn thương, cận lâm sàng, test kích thích, đơn thuốc) dùng tấm nền trắng bo góc của D3 và `PartCard` (`components/medical-record/part-card.tsx`: ô biểu tượng màu, tiêu đề, bóng nhẹ) để gom ô nhập thành nhóm; thẻ tổn thương, kết quả test và đơn thuốc cùng kiểu thẻ trắng có bóng. Hộp thông báo rỗng của bác sĩ (BS-50) và bệnh nhân (BN-65) hiện hình minh hoạ `NotificationEmptyIllustration` (`src/shared/components/illustrations/notification-empty.tsx`, từ `notification-empty.svg` của thiết kế); header BS-50 đã bỏ hai biểu tượng lọc và cài đặt. Admin và điều dưỡng không có hộp thông báo. Hộp thoại xác nhận của bác sĩ (xoá hồ sơ, tệp, tổn thương, kết quả test; chuyển hồ sơ sang trạng thái đóng; báo lỗi) dùng `showAlert` (`src/shared/components/ui/dialog.tsx`, cùng chữ ký với `Alert.alert`) thay cho hộp thoại hệ thống: thẻ trắng bo góc, ô biểu tượng tím hoặc đỏ, nút theo màu theme; `DialogHost` gắn một lần ở `src/app/_layout.tsx`. Màn bệnh nhân và admin vẫn dùng `Alert.alert`. Danh sách D1 đổi sang kiểu phẳng cam–tím (theo bản mô tả của người dùng, chuyển từ CSS sang React Native): chip lọc `FilterChip` bo 12, chip đang chọn có cạnh dưới cứng 2 px (cam cho "Mày đay cấp" và "Chờ xử lý", tím cho phần còn lại; số đếm chỉ có ở hai trạng thái mà thẻ tổng hợp đã đọc); tag `StatusTag` bo 8 có icon SVG trôi 3 px (2,6 s, lệch nhịp); thẻ `RecordListCard` bo 18, vạch màu bên trái, nút ">" ở đáy hàng trên, tập hồ sơ `Folder3D` dựng bằng View (React Native không có `translateZ`, nên độ sâu vẽ bằng độ lệch và cạnh dưới cứng 4 px) nhô 30 px ra khỏi góc trên phải và trôi 8 px (3,6 s) trên bóng elip. Một quy luật màu duy nhất, chỉ theo loại hồ sơ (`recordTone` trong `record-tags.tsx`): Mày đay cấp cam, Mày đay mạn tím, loại lạ xám. Tag loại, tag trạng thái, vạch và viền thẻ, avatar, tập hồ sơ và chip loại đang chọn đều theo màu đó; trạng thái chỉ phân biệt bằng icon và chữ (Hoàn tất là bản đặc của cùng màu); chip trạng thái luôn tím. Bỏ hết animation khi máy bật giảm chuyển động; chưa xem trên máy. Thẻ cũ `RecordCard` của worklist (BS-10) không còn dùng ở danh sách này. Thẻ hồ sơ của danh sách D1 (`RecordCard`) có ảnh đại diện bo vuông, tên đậm, viền nhạt theo màu loại (cam cho cấp, tím cho mạn), chip mã hồ sơ kèm biểu tượng và chấm tròn mũi tên. Thẻ tổng hợp ở đầu trang Hồ sơ giữ hình bác sĩ ở vị trí thiết kế (hơi xoay, lệch góc trên phải), nhô ra ngoài thẻ và đè lên trên: hình là phần tử anh em của thẻ (không phải con) với `zIndex` và `elevation` cao hơn thẻ. Trang Tài khoản của bác sĩ không còn tiêu đề "Cá nhân". Thanh tab dưới (dùng chung 4 vai trò, `src/shared/components/tab-bar.tsx`) bọc biểu tượng của tab đang chọn trong một vòng tròn cam trên nền tím, trượt sang tab mới bằng lò xo; đầu thanh bo tròn 28 và có bóng đổ lên trên (Reanimated `withSpring`, có độ trễ quán tính và nảy nhẹ; dự án không dùng GSAP vì đó là thư viện cho web). Tạo hồ sơ theo biểu mẫu (`POST /medical_records`): màn "Hồ sơ mới" có mục "Biểu mẫu" (các mẫu đang dùng của `GET /templates/all`); chọn một mẫu thì hồ sơ tạo theo mẫu và hai ô chẩn đoán được thay bằng việc điền trong tab "Biểu mẫu" (API này không nhận chẩn đoán và thời gian khởi phát), chọn "Không dùng biểu mẫu" thì tạo như cũ. Tab "Phiên khám" của D3 đổi sang kiểu phẳng cam–tím: nút "Tạo phiên khám" (cạnh dưới cứng 3 px, lún 2 px khi bấm, ô cam có dấu + trôi), mỗi phiên là một thẻ với ô ngày 3D (`DateTile3D`: dải tháng, ngày, hai khoen, trôi 5 px; phiên mới nhất dải cam và nhãn "Mới nhất", phiên cũ dải tím), thứ trong tuần tính từ ngày khám, mỗi thông tin một dòng, nút ">", nối nhau bằng đường chấm dọc (`VisitTimeline`), sắp giảm dần theo ngày; thanh tab có gạch chân cam 3 px chỉ rộng bằng chữ, chữ tab chọn tím đậm; hàng tag dưới đầu hồ sơ gồm mã hồ sơ, trạng thái, loại (màu tag theo loại hồ sơ như danh sách). Ảnh của câu hỏi biểu mẫu (`/answer-images`): câu `image_upload` và `mix_text_image` có nút "Thư viện", "Chụp ảnh", ảnh thu nhỏ và nút gỡ; ảnh tải lên với `purpose_category=answer_image` (BE từ chối mục đích khác) rồi gắn vào dòng trả lời (`POST /answer-images`), dòng này được tạo trước khi có ảnh đầu tiên; gỡ ảnh chỉ bỏ liên kết (`DELETE /answer-images/{id}`), tệp vẫn ở tab "Tệp". Đã thử API bằng Node; giao diện chưa xem trên máy. Tab "Tệp" đổi sang kiểu phẳng cam–tím: thẻ "Thêm ảnh vào hồ sơ" (hai tấm ảnh phẳng trôi, mục đích chọn bằng chip, "Khác" mở ô nhập, mô tả tối đa 200 ký tự có bộ đếm, hai nút cạnh dưới cứng, mẹo chụp), trạng thái trống có khung nét đứt, danh sách ảnh dạng thẻ ngang với tag mục đích (tổn thương cam, xét nghiệm và đơn thuốc tím, khác xám) và nút "⋮" (xem hoặc xoá); thumbnail và khung xem lớn đi qua `reachableMedia` (đổi host MinIO để máy thật tải được, chưa thử trên máy). Tag trạng thái hồ sơ (`record-status-tag.tsx`, `stickers.tsx`) có năm kiểu màu riêng (nháp xám, chờ xử lý cam, đang xử lý tím nhạt, hoàn tất tím đặc, đã huỷ nét đứt) kèm hình SVG nghiêng ở góc trên trái, đứng yên, cỡ nhỏ trong danh sách và cỡ lớn ở đầu hồ sơ, có biến thể `onDark`; hình dùng `filter: dropShadow` và `transformOrigin` của React Native (chưa xem trên máy). Tag loại bệnh và màu thẻ vẫn theo loại hồ sơ. Sửa điểm UAS7 từng ngày (thẻ "Nhật ký UAS7" của tab "Diễn biến tại nhà"): mỗi tuần có "Xem và sửa từng ngày", mỗi ngày hiện điểm ngứa (ISS) và sẩn phù (HSS) 0–3 và nút "Sửa" mở hai nhóm chọn cùng "Lưu" (`PUT /uas7-scores/{id}`, `src/doctor/api/uas7.ts`); sau khi lưu tổng tuần và biểu đồ tính lại ngay, hồ sơ đã đóng chỉ xem. Điểm do bệnh nhân tự ghi, nên bác sĩ chỉ chỉnh khi cần. API đã thử bằng Node (giá trị ngoài 0–3 bị từ chối); giao diện chưa xem trên máy. Đồng bộ thiết kế phẳng cam–tím sang role khác (bước 1–2): phần dùng chung nằm ở `src/shared/components/flat-records/` (`record-palette`, `status-tag`, `stickers`, `sticker-tag`, `record-tags`, `record-list-card`, `folder-3d`, `date-tile-3d`, `photo-stack-3d`, `empty-photos`, `hard-button`, `filter-chip`, `purpose-chips`); thư mục này không import gì từ `@/doctor`, bác sĩ chỉ còn lớp mỏng ánh xạ `RecordStatus` sang `StickerTag` (`doctor/components/medical-record/record-status-tag.tsx`). Danh sách "Bệnh án" của điều dưỡng (`nurse/pages/app/main/records.tsx`) dùng cùng thẻ, tag loại, tag trạng thái và tập hồ sơ 3D như bác sĩ; trạng thái chỉ nhận năm giá trị của `GET /medical-records` (`draft`, `pending`, `in_progress`, `completed`, `cancelled`), giá trị khác hiện nguyên văn không kèm hình. Màn "Hồ sơ của tôi" của bệnh nhân là một thẻ tóm tắt dữ liệu mẫu cộng các dòng menu, không có danh sách hồ sơ kèm loại và trạng thái nên chưa đổi. Ghi chú: `filter: dropShadow` của hình nghiêng chưa kiểm được trên iOS (chỉ chắc trên Android). Chip bộ lọc dùng chung của admin (`shared/components/ui/filter-chip.tsx`) chưa đổi. Biểu mẫu động (tab riêng "Biểu mẫu" của D3, giữa "Bệnh án lâm sàng" và "Phiên khám"; hồ sơ không có `template_id` thì tab báo trống): `GET /templates/{id}` cho mục và câu hỏi, `GET` và `PUT /medical_records/{id}/answers` cho câu trả lời, lưu một lần cho cả biểu mẫu (`src/doctor/api/record-forms.ts`, `components/medical-record/record-form.tsx`). Hỗ trợ kiểu `text`, `date`, `number`, `radio`, `checkbox`, `mix_text_image` (chỉ phần chữ) và `label`; `image_upload` chỉ nhắc dùng tab Tệp; điều kiện hiện câu hỏi (`show_if_answer`, `condition_rules`) chưa xử lý. Mẫu biểu mẫu chỉ ADMIN tạo được và DB mặc định rỗng: `npm run backend:seed:forms` (`scripts/dev-seed-forms.sql`) thêm hai mẫu giả (`MAN-KHAM-DAU-V1`, `CAP-KHAM-DAU-V1`) và gắn vào hồ sơ 3, 4, 5. API đã thử bằng Node (đọc cây mẫu, lưu và đọc lại câu trả lời, ô nhập thêm của radio và checkbox); giao diện chưa xem trên máy. Ảnh đại diện bác sĩ (tab Cá nhân): chạm vào ảnh để chọn từ thư viện, chụp ảnh (`PUT /profile/avatar`, trường `file`) hoặc xoá (`DELETE /profile/avatar`); ảnh hiện từ `avatar_url` của `GET /profile/person` (liên kết MinIO `localhost:9000`, trên máy thật chưa mở được nếu backend không đổi địa chỉ); chưa thử với backend thật. Tab Cá nhân bác sĩ đã bỏ hai dòng "Cỡ chữ" và "Trợ giúp & hỗ trợ", màn Cá nhân bệnh nhân đã bỏ dòng "Cỡ chữ lớn" (chỉ ghi nhớ, không đổi gì). `POST /exams` vẫn lỗi ở backend (thử lại 2026-12-15: vi phạm khoá ngoại `fk_phien_bat_buoc_cap`, backend điền `ma_subtype_cap` nhưng không tạo dòng `phienkhamcap`), nên app chưa có nút tạo phiên khám. Ảnh gắn vào mốc của đợt tổn thương (`/lesion-photos`) chỉ bệnh nhân làm được. Danh sách hồ sơ (D1) có bảng bộ lọc trắng, nút lọc có màu riêng (cam cho cấp, tím cho mạn, chấm theo trạng thái) và thẻ hồ sơ có vạch màu theo loại. Mã lỗi khi tạo hồ sơ (D2) hiện đúng lý do của backend; mã bệnh nhân là số sau "Mã BN", không phải mã hồ sơ HS-. Với dữ liệu mẫu, cả 3 bệnh nhân (2, 6, 7) đã có hồ sơ đang mở nên tạo hồ sơ mới trả "đã có hồ sơ đang mở"; bệnh nhân 8 (đăng ký qua API) chưa có hồ sơ để thử. Tab Bệnh nhân (ẩn) và BS-22 vẫn trỏ tới `/patient/[id]` nên mở ra màn trống. Hai tab con của BS-23 đã nối thật: UAS7 (mỗi chu kỳ là một tuần, điểm tuần bằng tổng điểm các ngày, "UAS7 gần nhất" lấy tuần đủ 7 ngày gần nhất; ghi chú chỉ báo ngày thiếu) và Tổn thương (đợt gần nhất từ `/lesion-episodes`, vị trí, ảnh mốc; điểm NRS backend không trả thì ẩn). Dữ liệu mẫu cho hai tab này nằm trong `scripts/dev-seed-clinical.sql` (`npm run backend:seed:clinical`, chạy lại không sao); mới seed một phần các bảng lâm sàng, còn nhiều bảng trống (xét nghiệm, nghiệm pháp, PROMs, phân quyền...). (5) Tờ đăng xuất bỏ dòng "bản nháp chưa đồng bộ" (dữ liệu giả) và phủ cả thanh tab. Đã kiểm trên emulator: đăng nhập, danh sách hồ sơ (thẻ tổng hợp, tag), chi tiết hồ sơ; **chưa kiểm**: D2, BS-23, tờ đăng xuất mới.
- **Chưa kiểm hết trên máy thật:** phần lớn màn đã chạy qua `tsc` và `lint`. Đã mở trên Android Emulator và thấy hiển thị: các màn đăng nhập của ba vai trò, các màn đầu của bệnh nhân, và khoảng 40 màn admin (đăng nhập admin có 2FA, bốn tab, các màn danh sách, chi tiết, cấu hình, HIS, xuất dữ liệu). **Chưa kiểm:** các luồng thao tác (xuất bản template, xử lý xung đột bản nháp, đồng bộ HIS, chặn PII, thử lại khi lỗi mạng), khai báo bệnh án nhánh A và B của bệnh nhân, nhiều màn bác sĩ, và việc đối chiếu giao diện admin với thiết kế từng màn. Có thể còn lỗi giao diện và logic.
- **Chữ do agent soạn và giả định nghiệp vụ** (thang điểm UAS7, câu hỏi AAS7, ngưỡng cảnh báo nguy cơ cao, câu chữ pháp lý, thời hạn lưu nhật ký...) chưa được bác sĩ lâm sàng, BA và designer duyệt.
- **Thanh chọn Bác sĩ / Bệnh nhân** ở màn đăng nhập không có trong thiết kế gốc, là phần thêm theo yêu cầu.
