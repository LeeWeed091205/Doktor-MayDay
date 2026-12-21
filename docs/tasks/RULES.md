# Quy tắc khi làm task nối API (Claude đọc file này trước mọi task)

Mỗi task nằm trong một file `docs/tasks/<số>-<tên>.md`. Làm đúng phạm vi của task, không sửa thêm chỗ khác.

**Từ 2026-12-20, API Design (sheet "API Design - IT4788") là chuẩn**, thay cho quy tắc cũ "code của BE đúng hơn sheet". Chỗ nào `backend/` khác design thì FE theo design. Type và hàm trong `src/shared/api/` đã ghép sẵn design, nên chỉ cần dùng `api:show`.

## 1. Tiết kiệm token: đọc gì, không đọc gì

- **Không đọc toàn bộ** các file sau. Chúng rất dài, mà task đã ghi sẵn phần cần dùng:
  - `src/shared/api/generated/schema.ts`
  - `src/shared/api/generated/openapi.json`
  - `window_navigation_new.html`
  - file xlsx API Design
  - thư mục `backend/`
  - `package-lock.json`
- Muốn biết một API nhận gì, trả gì thì chạy lệnh dưới đây. Lệnh in ra dòng import, params, query, body, data và mọi DTO liên quan:
  ```bash
  npm run -s api:show -- PROFILE_PERSON_GET    # theo mã API, tên hàm, path hoặc tên DTO
  npm run -s api:show -- uas7                  # tìm theo từ khoá
  ```
- Chỉ đọc những file mà task liệt kê ở mục "File". File dài thì đọc đúng đoạn cần (`offset`/`limit`, hoặc grep tên hàm trước).
- Thật sự phải xem BE thì grep đúng chỗ, ví dụ `grep -rn "UAS7_NO_ACTIVE_RECORD" backend/src/main/java`. Không mở cả thư mục.

## 2. Cách gọi API

```ts
import { getApiBaseUrl } from '@/shared/api/client';
import * as profileService from '@/shared/api/services/profile';
import type { PersonProfileResponse } from '@/shared/api/generated/schema';

export async function getX(): Promise<X> {
  if (!getApiBaseUrl()) {
    // nhánh mock: GIỮ NGUYÊN như cũ
  }
  const dto = await profileService.getPersonProfile();
  return toX(dto);
}

function toX(dto: PersonProfileResponse): X {
  return { name: dto.full_name ?? '' /* ... */ };
}
```

- **Chỉ gọi hàm trong `src/shared/api/services/`.** Không gọi `request('/...')` hay `fetch` bằng tay, không đoán endpoint. `api:show` không tìm thấy thì có nghĩa là design cũng không có API đó: giữ mock và ghi vào `docs/tasks/BE-requests.md`.
- **Không sửa tay** `src/shared/api/generated/` và `src/shared/api/services/`. BE đổi thì chạy `npm run api:fetch && npm run api:types` (BE phải đang chạy). Design có mà BE chưa có thì khai báo trong `scripts/api/design-overlay.json` rồi chạy `npm run api:types` (không cần BE).
- **Nhánh mock giữ nguyên.** App chạy không có `EXPO_PUBLIC_API_URL` thì vẫn phải như cũ, kể cả màn `/dev/...` chọn tình huống (scenario).
  - Module admin bọc mock trong `adminRequest(data, empty)`. Viết: `if (!getApiBaseUrl()) return adminRequest(mockData, emptyData);`, rồi mới đến phần gọi BE.
- **Không để snake_case lọt ra màn hình.** Viết hàm `toX()` trong file api, giữ type FE mà màn đang dùng. Chỉ đổi type khi BE thật sự không có dữ liệu. Khi đó cho field thành optional và để màn ẩn dòng đó, không bịa dữ liệu.
- Mọi field của **response** đều optional (`?`), nên map với `?? ''`, `?? 0`, `?? []`. Field trống BE gửi là `null` chứ không bỏ đi, dù type ghi `?`: kiểm tra bằng `== null`, **không** dùng `=== undefined`. Field của **request** dùng đúng tên TypeScript báo:
  - nhóm hồ sơ bệnh án dùng tên tiếng Việt (`loai_benh_an`...);
  - không gửi `valid_update` và `phone_number_provided`. Hai field này là getter của Java lọt vào spec, không phải field thật.
- **Component không đọc thẳng biến `let` ở cấp module.** App bật React Compiler, nó coi biến đó là hằng số và giữ mãi giá trị lần đầu, dù màn có vẽ lại. Đưa qua state hoặc `useSyncExternalStore`; mẫu: `src/shared/components/ui/dialog.tsx`.
- ID: phần lớn là `number`, nhưng một số DTO dùng `string` (UAS7, đơn thuốc, tổn thương). Cứ theo type. FE dùng id kiểu `string` thì map bằng `String(id)`, gửi lại bằng `Number(id)`.
- Ngày tháng:
  - `LocalDate` gửi và nhận dạng `'YYYY-MM-DD'`.
  - Mốc thời gian là ISO UTC (`...Z`): đổi sang giờ máy rồi mới hiển thị.
  - `date_of_birth` của `/profile/person` là **năm sinh** (số nguyên), không phải ngày. Còn khi gửi lên (đăng ký, tạo hay sửa Người) thì BE đòi `'YYYY-MM-DD'`.
- Giới tính ở BE chỉ có `"Nam"` hoặc `"Nu"` (**không dấu**), cả khi gửi lẫn khi nhận. Hiển thị thì đổi `"Nu"` thành "Nữ". FE `PatientGender` dùng `'male' | 'female'`.

## 3. Lỗi và mã phản hồi

`client.ts` đã xử lý envelope. Lỗi ném ra `ApiError` có:
- `message`: câu tiếng Việt, hiển thị thẳng được. BE chỉ trả câu tiếng Anh chung của mã thì `client.ts` đã đổi sang tiếng Việt;
- `status`: HTTP status;
- `code`: một trong 13 mã dưới đây;
- `errorKey`: tên lỗi trong design, ví dụ `ROLE_IN_USE`. BE **không** trả tên này. App chỉ điền được khi API có đúng một lỗi 1005 (`src/shared/api/conflicts.ts`), còn lại là `undefined`.

So mã bằng `isApiError(error, ResponseCode.CONFLICT)`, **không** viết số và **không** so khớp chuỗi `message`:

| Mã | `ResponseCode` | HTTP | Khi nào |
|---|---|---|---|
| 1000 | `OK` | 200, 201 | |
| 1001 | `INVALID_REQUEST` | 400 | thiếu, sai kiểu, sai giá trị; sai loại bệnh án (CAP/MAN) |
| 1002 | `AUTHENTICATION_REQUIRED` | 401 | token sai hoặc hết hạn. Client đã tự refresh, không tự xử lý lại |
| 1003 | `ACCESS_DENIED` | 403 | sai vai trò, hoặc dữ liệu của người khác |
| 1004 | `RESOURCE_NOT_FOUND` | 404 | không có; với phần chưa nhập thì hiểu là "chưa có" |
| 1005 | `CONFLICT` | 409 | trùng, đang được dùng, chưa có hồ sơ đang mở |
| 1006 | `RATE_LIMITED` | 429 | gọi quá nhanh |
| 1007 | `INVALID_CREDENTIALS` | 401 | sai tài khoản hoặc mật khẩu. Phiên vẫn còn |
| 1008 | `VERIFICATION_FAILED` | 400, 401 | sai hoặc hết hạn mã xác thực |
| 1009 | `FILE_TOO_LARGE` | 413 | |
| 1010 | `UNSUPPORTED_MEDIA_TYPE` | 415 | |
| 1011 | `SERVICE_UNAVAILABLE` | 503 | |
| 1012 | `INTERNAL_ERROR` | 500 | lỗi của BE. `message` có "Mã tra cứu: xxxx": gửi mã này cho BE, đừng vá ở FE |

API trả được nhiều lỗi 1005 (chấm điểm UAS7, đăng ký, sửa template, báo cáo trước tái khám) thì phân biệt theo ngữ cảnh, thường là đọc lại dữ liệu. Mẫu: `saveDiaryDayToBackend` trong `src/patient/api/home.ts`.

## 4. Bẫy đã biết của BE (đừng mất thời gian dò lại)

- Phân trang:
  - admin, rbac, topology: `{items, page, page_size, total_items, total_pages}`, `page` **bắt đầu từ 1**.
  - `/medical-records`: query `page` (**gửi từ 1**) và `size`. Kết quả `{content, number, size, totalElements, totalPages}`, trong đó `number` **đếm từ 0** (trang 1 trả `number: 0`).
- Dữ liệu seed rất ít: 1 chi nhánh, 0 phòng khám, 0 thuốc, 2 quyền, chưa vai trò nào được gán quyền. Cần nhiều dữ liệu thì chạy `npm run backend:seed:bulk` (31 bệnh nhân có hồ sơ, phiên khám, nhật ký, đơn thuốc; tài khoản ghi ở đầu `scripts/dev-seed-bulk.sql`).
- `/profile/employee` chỉ trả `person_id` và `branch_id`. Tên chi nhánh lấy qua `topologyService.getBranch`; bác sĩ cũng gọi được API này.

## 5. Chạy thử

- BE: `cd backend && docker compose up -d --build`, rồi ở thư mục gốc chạy `npm run backend:seed` (chỉ cần một lần).
- Bản web chạy được với BE (BE đã bật CORS cho `http://localhost:8081`, BE-1); máy ảo Android hoặc điện thoại có Expo Go cũng được. Đặt trong `.env`:
  - máy ảo Android: `EXPO_PUBLIC_API_URL=http://10.0.2.2:8080/api/v1`
  - máy ảo iOS: `EXPO_PUBLIC_API_URL=http://localhost:8080/api/v1`
  - điện thoại thật: `EXPO_PUBLIC_API_URL=http://<IP LAN của máy chạy BE>:8080/api/v1`
- Đổi `.env` xong phải chạy `npx expo start -c`.
- Thử nhanh một API không cần app (Git Bash):
  ```bash
  curl -s -X POST localhost:8080/api/v1/auth/login -H 'Content-Type: application/json' -d '{"login_identifier":"bacsi@mayday.example","password":"Demo@2026"}'
  ```
- Tài khoản:

  | Vai trò | Đăng nhập | Mật khẩu |
  |---|---|---|
  | Admin | `0900000001` | `Admin@123` |
  | Admin | `tran.thu.ha` | `Admin@2026` |
  | Bác sĩ | `bacsi@mayday.example` | `Demo@2026` |
  | Bệnh nhân | `0912345678` | `Patient@123` |

## 6. Xong task khi

1. `npx tsc --noEmit` và `npx expo lint` không lỗi, không cảnh báo.
2. Chạy được cả hai chế độ:
   - **không** có `EXPO_PUBLIC_API_URL`: mock như cũ;
   - **có** URL: dữ liệu thật hiện đúng, và lỗi (mất mạng, 1003, 1004...) hiện thông báo tiếng Việt chứ không treo màn.
3. Không thêm package. Nếu buộc phải thêm thì dùng `npx expo install`, và hỏi người giao task trước.
4. Đánh dấu `[x]` cho task trong `docs/tasks/CHECKLIST.md`. Gặp việc của BE thì ghi vào `BE-requests.md`.
5. Commit nhỏ, message tiếng Anh, mô tả việc đã làm. Không commit `.env`, file xlsx API Design, `.planning/`.

Báo cáo cuối task, ngắn gọn:
- đã nối những hàm nào;
- những gì còn mock, và vì sao;
- đã thử những gì, gồm cả chế độ mock;
- những việc cần BE.
