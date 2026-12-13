# Bệnh nhân (`src/patient/`)

| Thư mục | Chứa |
|---|---|
| `pages/` | Nội dung các màn hình (bảng dưới) |
| `components/` | Thành phần giao diện; `record/` cho khai báo bệnh án, `illustrations/` cho hình minh hoạ |
| `api/` | Dữ liệu giả: auth (OTP), home, intake, record |
| `logic/` | Không phải giao diện: tính điểm UAS7, nguy cơ, sàng lọc, rẽ nhánh, cấp cứu, bản nháp khai báo, cổng phiên, hook mạng và thông báo chưa đọc; `record/` là bộ câu hỏi và luồng khai báo bệnh án (nhánh A, B) |

Quy ước: file trong `src/app/(patient)/...` chỉ có một dòng `export { default } from '@/patient/pages/...'`. Đường dẫn của file đó quyết định URL. Danh sách URL: `src/routes.ts` (`Routes.patient`).

## Màn hình

| Mảng | Trong `pages/` | URL |
|---|---|---|
| Vào app | `welcome`, `screening`, `emergency` | `/welcome`, `/screening`, `/emergency` |
| Đăng nhập bằng số điện thoại | `phone-login`, `otp`, `patient-expired`, `access-denied` | `/phone-login`, `/otp`, `/patient-expired`, `/access-denied` |
| 4 tab chính | `home/today`, `home/records`, `home/inbox`, `home/me` | `/today`, `/records`, `/inbox`, `/me` |
| Khai báo ban đầu | `intake/` (identity, history, duration, lesion-type, triggers, photos, admin, compare, risk) | `/intake/<bước>` |
| Khai báo bệnh án | `record/` (map, step, result, done, photos) | `/record/map`, `/record/step`, `/record/result`, `/record/done`, `/record/photos` |
| Nhật ký | `diary/` (index, day, aas7, history, cycle) | `/diary`, `/diary/day`, `/diary/aas7`, `/diary/history`, `/diary/cycle` |
| Khác | `appointment`, `notification-settings` | `/appointment`, `/notification-settings` |

Màn đăng nhập thật nằm ở `src/shared/components/auth/unified-login.tsx`; `phone-login` chỉ mở nó trên tab Bệnh nhân.
