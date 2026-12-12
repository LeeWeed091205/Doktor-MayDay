# Bác sĩ (`src/doctor/`)

| Thư mục | Chứa |
|---|---|
| `pages/` | Nội dung các màn hình (bảng dưới) |
| `components/` | Thành phần giao diện, chia theo mảng: attachments, notifications, patients, profile, records, sync, worklist |
| `api/` | Dữ liệu giả: worklist, patients, records, attachments, notifications, profile, sync, auth |

Quy ước: file trong `src/app/(doctor)/...` chỉ có một dòng `export { default } from '@/doctor/pages/...'`. Đường dẫn của file đó quyết định URL. Nhóm `(doctor)`, `(auth)`, `(tabs)` không thêm gì vào URL. Danh sách URL: `src/routes.ts` (`Routes.doctor`).

## Màn hình

| Mảng | Thư mục trong `pages/` | URL |
|---|---|---|
| Đăng nhập, quên mật khẩu, mã xác nhận, mật khẩu mới, hết phiên | `auth/` | `/login`, `/forgot-password`, `/verify-code`, `/new-password`, `/password-changed`, `/session-expired` |
| 4 tab chính | `tabs/` | `/` (danh sách việc), `/patients`, `/notifications`, `/profile` |
| Một ca trong danh sách việc | `worklist/[id]/` | `/worklist/:id`, `/accept`, `/conflict` |
| Hồ sơ một bệnh nhân | `patient/[id]/`, `patient/new.tsx` | `/patient/:id` (tổng quan, `/lesions`, `/uas7`), `/patient/new` |
| Điền bệnh án theo bước | `record/[id]/`, `record/new.tsx` | `/record/:id/<bước>` (administrative, history, cindu, course, diagnosis, treatment, follow-up, lab-order, lab-results, photos, review, completed, sync-conflict) |
| Chi tiết thông báo | `notification/[id].tsx` | `/notification/:id` |
| Cài đặt tài khoản | `account/` | `/account/notifications`, `/account/password`, `/account/templates` |

`[id]` là phần đổi theo từng bản ghi, không phải tên thư mục thật trong URL.
