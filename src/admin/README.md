# Quản trị (`src/admin/`)

| Thư mục | Chứa |
|---|---|
| `pages/` | Nội dung các màn hình (bảng dưới) |
| `components/` | Thành phần giao diện (hàng, thẻ, sheet, ô lọc, hình minh hoạ) |
| `api/` | Dữ liệu giả: auth, overview, users, templates, audit, profile, rules, his, export, scenario |
| `logic/` | Không phải giao diện: thử lại khi lỗi mạng, hook tải dữ liệu và thao tác, che dữ liệu cá nhân (PII), kiểm tra tài khoản, đọc và định dạng ngưỡng, bộ lọc nhật ký, cổng phiên |

Quy ước: file trong `src/app/admin/...` chỉ có một dòng `export { default } from '@/admin/pages/...'`. Thư mục `admin/` là thư mục thật nên mọi URL bắt đầu bằng `/admin`. Danh sách URL: `src/routes.ts` (`Routes.admin`).

## Màn hình

| Mảng | Trong `pages/` | URL |
|---|---|---|
| Đăng nhập và mã 2FA | `auth/` | `/admin/login`, `/admin/two-factor` |
| 4 tab chính | `app/main/`: overview, users, templates, me | `/admin/overview`, `/admin/users`, `/admin/templates`, `/admin/me` |
| Tài khoản | `app/accounts/` | `/admin/accounts/new`, `/import`, `/permissions`, `/:id`, `/:id/edit`; `/admin/pending-accounts` |
| Vai trò và quyền | `app/roles/` | `/admin/roles`, `/admin/roles/:id` |
| Nhật ký hệ thống | `app/logs/` | `/admin/logs`, `/filter`, `/export`, `/pii`, `/event/:id`. Có backend: `/admin/logs` và `/event/:id` hiện log request (`/admin/request-logs`, lối vào ở tab Hệ thống → Giám sát); `/filter`, `/export`, `/pii` vẫn là mock |
| Template | `app/templates/[id]/` (index, preview, publish, compare, draft), `app/catalogs/[key]` | `/admin/templates/:id`, `/admin/templates/:id/preview`, `/admin/templates/:id/publish` (AD-33, AD-34 là hộp xác nhận trong màn này), `/admin/templates/:id/compare` (AD-35), `/admin/templates/:id/draft` (AD-37), `/admin/catalogs/:key` (AD-36) |
| Giám sát | `app/` | `/admin/quality`, `/safety`, `/cdss`, `/anomalies`, `/patients`, `/researchers` |
| Cấu hình & tuân thủ | `app/config`, `app/rules/` (index, `[id]/index`, `[id]/test`), `app/endotype` | `/admin/config` (màn trung gian, mở từ tab Cá nhân), `/admin/rules` (AD-40), `/admin/rules/:id` (AD-41), `/admin/rules/:id/test` (AD-42), `/admin/endotype` (AD-43) |
| HIS | `app/his/` (index, sync, log) | `/admin/his` (AD-60), `/admin/his/sync` (AD-61), `/admin/his/log` (AD-62); mở từ `/admin/config` |
| Xuất dữ liệu & tuân thủ | `app/export/` (index, blocked), `app/compliance/` (deletion-request, reports) | `/admin/export` (AD-63), `/admin/export/blocked` (AD-64, mở từ AD-63 khi bị chặn), `/admin/compliance/deletion-request` (AD-65), `/admin/compliance/reports` (AD-66); AD-63, AD-65, AD-66 mở từ `/admin/config` |
| Cá nhân: phiên, bảo mật | `app/devices`, `app/security` | `/admin/devices` (AD-04), `/admin/security` (AD-05); mở từ tab Cá nhân. Thiết kế không vẽ hai màn này, nên chỉ đọc, chờ designer duyệt |
| Hết phiên | `auth/session-expired` | `/admin/session-expired` (AD-06); API trả 401 thì xoá phiên và chuyển tới đây. Thử bằng nút `expired` ở `/dev/admin` |
| Không đủ quyền | `app/no-permission` | `/admin/no-permission` |

Mọi lệnh gọi mạng đi qua hàm thử lại trong `logic/retry.ts` (tối đa 3 lần, không thử lại với lỗi 4xx). Phiên admin chỉ lưu trong bộ nhớ.
