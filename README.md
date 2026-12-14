# DR MAYDAY: app di động (Bác sĩ, Bệnh nhân, Quản trị)

App Expo / React Native cho Bệnh viện Da liễu Trung ương, tập trung vào **mày đay và phù mạch**. Một app duy nhất có ba vai trò, mỗi vai trò có nhóm màn riêng:

| Vai trò | Vào từ đâu | Phạm vi |
|---|---|---|
| **Bác sĩ** | `/login` (tab "Bác sĩ") | Việc cần làm, bệnh nhân, bệnh án nhiều bước, xét nghiệm và ảnh, thông báo, cá nhân |
| **Bệnh nhân** | Màn chào `/welcome` rồi sàng lọc, hoặc `/phone-login` (tab "Bệnh nhân") | Sàng lọc báo động đỏ, đăng nhập SĐT + OTP, khai báo ban đầu, Hôm nay, nhật ký UAS7 / AAS7, hồ sơ, thông báo, khai báo bệnh án nhánh A và B |
| **Quản trị (admin)** | `/admin/login` (không có tab trên màn đăng nhập chung) | Tổng quan, nhật ký, người dùng, template, quy tắc, HIS, xuất dữ liệu |

> **Quan trọng:** hiện **chưa có backend**. Toàn bộ dữ liệu là **dữ liệu giả (mock)** nằm trong `src/*/api/`, tên và số liệu là hư cấu. Không dùng dữ liệu thật.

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

**Backend thật cho các màn Cá nhân và điều dưỡng** (nhánh `huylg5105`): chọn máy chủ bằng `EXPO_PUBLIC_API_TARGET=local|vps`, địa chỉ lấy từ `EXPO_PUBLIC_API_URL_LOCAL` (mặc định `http://localhost:8080`, Android tự đổi `localhost` thành `10.0.2.2`) hoặc `EXPO_PUBLIC_API_URL_VPS`. Đường dẫn gốc API là `/api/v1` (`src/shared/api/config.ts`). Chạy backend bằng `docker compose up -d` trong `backend/`, Swagger ở `http://localhost:8080/swagger-ui.html`. Đăng nhập thử bằng trang `/dev/live` với tài khoản seed của backend (admin `0900000001` / `Admin@123`, bệnh nhân `0912345678` / `Patient@123`). Backend chưa có tài khoản bác sĩ hay điều dưỡng seed sẵn. Thư mục `backend/` **không được sửa**; FE sửa, thêm, bớt màn cho khớp API của backend.

**Màn đã nối API thật**: Cá nhân của bác sĩ, bệnh nhân, admin và điều dưỡng (`GET/PUT /profile/person`, `/profile/patient`, `/profile/employee`, `GET /branches`), và toàn bộ phía điều dưỡng (hồ sơ bệnh án, lần khám, sinh hiệu, phiên kích thích). Hai lỗi của backend (không phải của FE): `GET /roles` và `GET /branches` trả 500 nếu không có từ khoá, nên màn "Chi nhánh công tác" chỉ liệt kê sau khi gõ từ khoá. `date_of_birth` được trả về chỉ gồm năm, còn PUT nhận `YYYY-MM-DD`.

## Tài khoản và mã giả lập

Tất cả là dữ liệu hư cấu để chạy thử (`.example` là tên miền dành riêng, không có người dùng thật). Mật khẩu và mã nằm sẵn trong `src/doctor/api/auth.ts`, `src/patient/api/auth.ts`, `src/admin/api/auth.ts`, `src/patient/api/intake.ts`.

### Bác sĩ

Đăng nhập ở `/login`, tab **Bác sĩ**.

| Mục | Giá trị |
|---|---|
| Email | `bacsi@mayday.example` |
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
| Mã OTP đúng | `135790` (mã khác báo sai) |
| Giả lập mất mạng khi gửi mã | số `0000000000` |
| Giới hạn gửi mã | Quá 3 lần liên tiếp thì báo giới hạn |
| Mã bệnh nhân HIS để tra khi khai báo ban đầu (BN-10) | `DL-2026-04127` (điền sẵn họ tên, năm sinh... từ HIS giả) |
| Số điện thoại đã có hồ sơ (hiện màn BN-12 khi nhập ở BN-11) | `0912345678` |

### Quản trị (admin)

Vào thẳng route `/admin/login` (mở bằng deep link, ví dụ `exp://<IP>:8081/--/admin/login`, hoặc từ `/dev/admin`). Màn đăng nhập chung không có lối vào admin.

| Mục | Giá trị |
|---|---|
| Tên đăng nhập | `tran.thu.ha` |
| Mật khẩu | `Admin@2026` |
| Mã xác thực 2 bước | `246810` |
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
    api/               client.ts (gọi HTTP)
    auth/              Phiên đăng nhập (SecureStore), vai trò doctor / patient / admin
    hooks/, constants/ Hook dùng chung; theme (màu, font, khoảng cách)
  routes.ts            Danh sách mọi URL của 3 vai trò
```

Quy ước: đường dẫn file trong `src/app/` quyết định URL, nội dung màn hình và mọi thứ khác nằm trong thư mục của vai trò (`doctor`, `patient`, `admin`) hoặc `shared`. Import dùng bí danh `@/` (ví dụ `@/patient/logic/uas7`). Nhóm `(doctor)` và `(patient)` trong ngoặc **không thêm tiền tố URL** (ví dụ `/worklist`, `/today`), còn `admin/` là thư mục thật nên URL có tiền tố `/admin`. Mỗi vai trò có README riêng liệt kê màn nào ở đâu và URL tương ứng: `src/doctor/README.md`, `src/patient/README.md`, `src/admin/README.md`. Danh sách URL nằm ở `src/routes.ts`. Thêm màn mới: viết nội dung ở `src/<vai trò>/pages/`, rồi tạo file 1 dòng `export { default } from '@/<vai trò>/pages/...';` đúng đường dẫn URL trong `src/app/`. Màu, font, khoảng cách lấy từ `src/shared/constants/theme.ts`, không viết mã hex rải rác. Route có kiểu (`typedRoutes`): thêm file route mới thì cần sinh lại `.expo/types/router.d.ts` bằng cách chạy `npx expo start` một lần, nếu không `tsc` sẽ báo route không tồn tại.
## Xử lý sự cố

- **Màn hình hiện bản cũ / code mới không có tác dụng:** `npx expo start --clear`, đóng hẳn Expo Go rồi mở lại.
- **iPhone báo "You need to be signed in to Expo Go and Expo CLI":** chạy `npx expo login` trong cửa sổ terminal của bạn (cần nhập email và mật khẩu Expo), đăng nhập cùng tài khoản trong Expo Go.
- **Điện thoại không kết nối được tới máy tính:** máy tính và điện thoại phải cùng Wi-Fi; [chưa kiểm] Tường lửa Windows có thể chặn cổng 8081.
- **Android Emulator rất chậm / hộp thoại "System UI isn't responding":** chọn *Wait*; [Inference] máy cần nhiều RAM trống (máy dựng dự án này bị thiếu RAM khi chạy emulator cùng Metro).
- **Chữ cuối của nhãn bị cắt trên Android** (ví dụ "Trên 24 giờ" thành "Trên 24"): đã sửa ở nhiều nút; nếu gặp ở chỗ khác, thêm `alignItems: 'stretch'` cho khung chứa và `textAlign: 'center'` cho chữ.

## Trạng thái hiện tại và giới hạn

- **Nhóm màn backend không có API đã bị bỏ khỏi giao diện** (nhánh `huylg5105`, theo quyết định "backend là nguồn sự thật"): admin (tổng quan, chất lượng, an toàn, CDSS, bất thường, nhật ký kiểm toán, template, quy tắc, HIS, xuất dữ liệu, tuân thủ, nhập CSV, duyệt tài khoản, nghiên cứu viên, thiết bị, bảo mật), bác sĩ (worklist, thông báo, mẫu bệnh án, xung đột đồng bộ) và bệnh nhân (hộp thư, cài đặt thông báo, AAS7). Tab chính của bác sĩ là "Bệnh nhân", tab admin là "Người dùng" và "Cá nhân".
- **Vai trò điều dưỡng (mới)**: `src/nurse/` với URL bắt đầu bằng `/nurse` (bệnh án, lần khám, sinh hiệu, phiên kích thích, Cá nhân). Chỉ chạy với backend thật, không có dữ liệu giả; xem `src/nurse/README.md`. Cổng đăng nhập cho điều dưỡng thuộc phần auth do người khác phụ trách, chưa nối.
- **Dữ liệu giả ở phần còn lại**: các màn chưa nối vẫn dùng mock. Chưa thử trên emulator các màn Cá nhân mới và ba màn `person`, `medical`, `employee` (đã gọi thử API thật bằng script, xem lịch sử commit).
- **Chưa kiểm hết trên máy thật:** phần lớn màn đã chạy qua `tsc` và `lint`. Đã mở trên Android Emulator và thấy hiển thị: các màn đăng nhập của ba vai trò, các màn đầu của bệnh nhân, và khoảng 40 màn admin (đăng nhập admin có 2FA, bốn tab, các màn danh sách, chi tiết, cấu hình, HIS, xuất dữ liệu). **Chưa kiểm:** các luồng thao tác (xuất bản template, xử lý xung đột bản nháp, đồng bộ HIS, chặn PII, thử lại khi lỗi mạng), khai báo bệnh án nhánh A và B của bệnh nhân, nhiều màn bác sĩ, và việc đối chiếu giao diện admin với thiết kế từng màn. Có thể còn lỗi giao diện và logic.
- **Chữ do agent soạn và giả định nghiệp vụ** (thang điểm UAS7, câu hỏi AAS7, ngưỡng cảnh báo nguy cơ cao, câu chữ pháp lý, thời hạn lưu nhật ký...) chưa được bác sĩ lâm sàng, BA và designer duyệt.
- **Thanh chọn Bác sĩ / Bệnh nhân** ở màn đăng nhập không có trong thiết kế gốc, là phần thêm theo yêu cầu.
