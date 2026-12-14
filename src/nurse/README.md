# Điều dưỡng (`src/nurse/`)

Vai trò mới, **chỉ chạy với backend thật** (không có dữ liệu giả). Nếu chưa cấu hình `EXPO_PUBLIC_API_TARGET`, các hàm trong `api/records.ts` báo "Chưa cấu hình máy chủ". Backend chỉ cho điều dưỡng (`dieu_duong`) dùng nhóm endpoint kích thích (`StimulationTestController`); các endpoint bệnh án, lần khám, sinh hiệu có thể từ chối tuỳ vai trò. [Unverified] chưa thử với tài khoản điều dưỡng thật vì backend chưa seed sẵn.

| Màn | URL | API |
|---|---|---|
| Danh sách bệnh án | `/nurse/records` | `GET /medical-records?page=&size=20` |
| Chi tiết bệnh án | `/nurse/record/[id]` | `GET /medical-records/{id}`, `GET /exams?record_id=` |
| Lần khám, sinh hiệu | `/nurse/exam/[id]` | `GET /exams/{id}`, sinh hiệu của lần khám |
| Phiên kích thích | `/nurse/exam/[id]/stimulation?record=` | phiên kích thích theo bệnh án và lần khám |
| Cá nhân | `/nurse/me` | `GET /profile/person`, `/profile/employee`, `GET /branches/{id}` |
| Sửa thông tin cá nhân | `/nurse/profile/person` | `GET/PUT /profile/person` |
| Chi nhánh công tác | `/nurse/profile/employee` | `GET/PUT /profile/employee`, `GET /branches?keyword=` |

Cấu trúc: `api/records.ts` (gọi backend), `logic/session-gate.tsx` (cổng phiên, vai trò `nurse` trong `src/shared/auth/session.ts`), `logic/labels.ts` (nhãn loại và trạng thái), `pages/app/...` (nội dung màn). File route trong `src/app/nurse/` chỉ re-export. Giao diện dùng lại bộ thành phần của admin (`src/admin/components`).

Đăng nhập điều dưỡng thuộc phần auth do người khác phụ trách, chưa nối: màn bị từ chối chuyển về `/login`.
