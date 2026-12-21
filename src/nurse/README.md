# Điều dưỡng (`src/nurse/`)

**Chưa ai vào được app này.** Tài khoản `dieu_duong` đăng nhập thì vào app bác sĩ (`toSessionRole` trong `src/doctor/api/auth.ts`), không có phiên nào mang vai trò `nurse`. Theo API Design, điều dưỡng cũng không được đọc danh sách hồ sơ, chi tiết hồ sơ, phiên khám và sinh hiệu (mã 1003); chỉ đọc và nhập được test kích thích. Giữ hay bỏ app này: xem "Cần nhóm chốt" mục 4 trong `docs/tasks/7-dot-3-theo-api-design.md`.

App chỉ chạy với backend thật, không có dữ liệu giả. Chưa cấu hình `EXPO_PUBLIC_API_TARGET` thì các hàm trong `api/records.ts` báo "Chưa cấu hình máy chủ".

| Màn | URL | API |
|---|---|---|
| Danh sách bệnh án | `/nurse/records` | `GET /medical-records?page=&size=20` |
| Chi tiết bệnh án | `/nurse/record/[id]` | `GET /medical-records/{id}`, `GET /exams?record_id=` |
| Lần khám, sinh hiệu | `/nurse/exam/[id]` | `GET /exams/{id}`, sinh hiệu của lần khám |
| Phiên kích thích | `/nurse/exam/[id]/stimulation?record=` | phiên kích thích theo bệnh án và lần khám |
| Cá nhân | `/nurse/me` | `GET /profile/person`, `/profile/employee`, `GET /branches/{id}` |
| Sửa thông tin cá nhân | `/nurse/profile/person` | `GET/PUT /profile/person` |
| Chi nhánh công tác | `/nurse/profile/employee` | `GET/PUT /profile/employee`, `GET /branches?keyword=` |

Cấu trúc: `api/records.ts` (dùng lại các hàm của `src/doctor/api/`), `logic/session-gate.tsx` (cổng phiên, vai trò `nurse` trong `src/shared/auth/session.ts`), `logic/labels.ts` (cách hiện giá trị trống), `pages/app/...` (nội dung màn). File route trong `src/app/nurse/` chỉ re-export. Giao diện dùng lại bộ thành phần của admin (`src/admin/components`).
