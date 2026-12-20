# Danh sách việc: nối backend và làm FE

Bộ task để nối `backend/` vào app và làm các màn còn thiếu. Mỗi task ghi sẵn API, file cần sửa, cách map dữ liệu, các bẫy đã biết và cách kiểm tra, để Claude làm đúng ngay lần đầu mà không phải dò cả repo.

- **`CHECKLIST.md`: ai làm gì, theo thứ tự nào, prompt để dán cho từng task, đánh dấu tiến độ.** Mở file này trước.
- `RULES.md`: quy tắc chung. **Claude đọc file này trước mọi task.**
- `BE-requests.md`: việc cần backend làm. Phần lớn các chỗ bị chặn nằm ở đây.
- `2.0-quy-uoc-admin.md`: quy ước riêng cho các task admin (2.x, 5.x).

## Cách giao task cho Claude

Prompt riêng của từng task nằm trong `CHECKLIST.md`. Khung chung như sau.

Mỗi task mở **một phiên Claude mới** (hoặc gõ `/clear`). Phiên cũ còn ngữ cảnh của task trước, vừa tốn token vừa dễ làm lẫn. Dán câu sau, thay tên file:

```
Làm task docs/tasks/1.5-nhat-ky-uas7.md.
Đọc docs/tasks/RULES.md trước. Chỉ đọc những file task liệt kê; muốn xem API thì dùng `npm run -s api:show -- <mã API>`.
Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, rồi báo cáo theo mục 6 của RULES.
```

Task nằm trong file có nhiều mục (giai đoạn 3, 4, 5) thì viết: `Làm mục 3.4 trong docs/tasks/3-bac-si-ho-so.md (đọc phần đầu file và mục 3.4).`

Mẹo để ít tốn token và ít lỗi:
- **Bật BE trước khi giao task** (`cd backend && docker compose up -d`), để Claude thử được ngay.
- Claude bắt đầu đọc `schema.ts`, `openapi.json`, `window_navigation_new.html` hay cả thư mục `backend/` thì dừng lại và nhắc nó dùng `api:show`.
- Đừng dán cả file vào chat. Đưa đường dẫn là đủ.
- Claude hỏi "có nên làm thêm X không" thì trả lời theo task. Việc ngoài task để task khác.
- Gặp việc của BE thì ghi vào `BE-requests.md` rồi làm tiếp phần còn lại, đừng chờ.

## Danh sách task

Danh sách để tra cứu. Ai làm và tiến độ ghi ở `CHECKLIST.md`.

### Giai đoạn 0: Nền (xong)

Lớp gọi API sinh từ backend (`src/shared/api/services/`), refresh token, kiểm tra phiên lúc mở app, đăng nhập/đăng xuất/quên/đổi mật khẩu cho cả 3 vai trò, seed tài khoản thử. Chi tiết xem README gốc, mục "Lớp gọi API".

### Giai đoạn 1: Màn đã có, chỉ cần nối

(1.2 và 1.3 trong kế hoạch cũ đã gộp vào 1.1.)

| Task | File | Phụ thuộc | Độ khó |
|---|---|---|---|
| 1.1 Hồ sơ cá nhân 3 vai trò (C1) | `1.1-ho-so-ca-nhan.md` | — | dễ |
| 1.4 Sàng lọc phản vệ (G6, G7) | `1.4-sang-loc-phan-ve.md` | — | TB |
| 1.5 Nhật ký UAS7 (P1–P3) | `1.5-nhat-ky-uas7.md` | — | TB–khó |
| 1.6 Bệnh nhân đăng ký (G5) | `1.6-dang-ky-benh-nhan.md` | — | TB, 1 màn mới |

### Giai đoạn 2: Admin, màn đã có

| Task | File | Phụ thuộc | Độ khó |
|---|---|---|---|
| 2.1 Vai trò và ma trận quyền (A6, A7) | `2.1-vai-tro-ma-tran-quyen.md` | (BE-2, BE-7 khi thử) | khó, sửa màn |
| 2.2 Tài khoản bác sĩ (A3, A5) | `2.2-tai-khoan-bac-si.md` | 2.1 | TB |
| 2.3 Bệnh nhân (A4) | `2.3-benh-nhan-admin.md` | — | dễ |
| 2.4 Tạo tài khoản | `2.4-tao-tai-khoan.md` | 2.1, 2.2 | khó |

### Giai đoạn 3: Bác sĩ, hồ sơ bệnh án (`3-bac-si-ho-so.md`)

| Task | Phụ thuộc | Độ khó |
|---|---|---|
| 3.0 Chốt mô hình (trưởng nhóm) | — | quyết định, **đã chốt** |
| 3.1 D1 Danh sách hồ sơ | 3.0 | TB, màn mới |
| 3.2 Tab Bệnh nhân | BE-3 | — |
| 3.3 D2 Tạo hồ sơ | 3.1, BE-3 | TB |
| 3.4 D3 Chi tiết hồ sơ, D4 form CAP/MAN | 3.1 | rất khó, nên tách 3.4a/b/c |
| 3.5 D5 Phiên khám, D6 Tổng quan | 3.4, 5.1 | TB |
| 3.6 D6a–c Khám, sinh tồn, tổn thương | 3.5 | khó |
| 3.7 D6e–g Cận lâm sàng, test, đơn thuốc | 3.5, 5.4 | khó |
| 3.8 D7 Diễn biến tại nhà | — | TB |
| 3.9 D8 Tệp đính kèm | 3.4 | TB |

### Giai đoạn 4: Bệnh nhân (`4-benh-nhan.md`)

| Task | Phụ thuộc | Độ khó |
|---|---|---|
| 4.1 Đợt tổn thương, bản đồ, ảnh (P6–P10) | — | khó, màn mới |
| 4.2 Hồ sơ của tôi (P11–P14) | BE-4 (một phần) | TB, màn mới |
| 4.3 Lịch sử và chu kỳ UAS7 (P3, P4) | 1.5 | TB |
| 4.4 Trang chủ bệnh nhân (P1) | 1.1, 1.5 | dễ |

### Giai đoạn 5: Admin, màn mới (`5-admin-man-moi.md`)

| Task | Phụ thuộc | Độ khó |
|---|---|---|
| 5.1 Chi nhánh, phòng khám (A8, A9) | — | TB |
| 5.2 Người, nhân viên, form bệnh nhân (A2, A5, A4) | 2.2, 2.3 | TB |
| 5.3 Thêm/sửa/xoá vai trò (A6), quyền hạn (A10) | 2.1 | dễ |
| 5.4 Danh mục y khoa (A11) | — | TB |

### Đợt 2: Bệnh nhân và Admin (`6-dot-2-benh-nhan-admin.md`, từ 2026-12-19)

Bệnh nhân 6.1–6.8, admin 6.9–6.14. Người làm và thứ tự: mục "Đợt 2" trong `CHECKLIST.md`.

### Đợt 3: theo API Design (`7-dot-3-theo-api-design.md`, từ 2026-12-20)

Mã phản hồi, trạng thái phiên khám, báo cáo trước tái khám, nhật ký AAS7: 7.1–7.10. Người làm: mục "Đợt 3" trong `CHECKLIST.md`.

## Thứ tự và chia người

Xem `CHECKLIST.md`: 5 làn (Admin, Bệnh nhân, Hồ sơ bệnh án kèm điều phối, Phiên khám, Backend), thứ tự trong từng làn, thứ tự merge để tránh conflict, và checklist review PR.

## Giữ mock, chờ BE hoặc không có trong spec

| Phần FE | Lý do |
|---|---|
| Cài đặt thông báo, FCM (`POST /notifications/token` cần `expo-notifications`) | BE không có cài đặt; app chưa có FCM. Thông báo bác sĩ đã nối, hộp thư bệnh nhân làm ở 6.1 |
| Khai báo bệnh án của bệnh nhân (`/record/step`, phần lâm sàng của intake) | design cho phép ghi qua `FORM_*` (BE-8), chờ nhóm chốt luồng |
| Worklist, đồng bộ HIS, xung đột đồng bộ, `lookupHis` | không có trong spec. 3.0 đã chốt: chỉ còn ở chế độ mock, màn mới không có |
| Admin: chất lượng, an toàn, CDSS, bất thường; các thẻ thống kê của tổng quan | BE không có API thống kê. Tổng quan (6.13) chỉ dùng số tổng của các danh sách |
| Admin: rules, endotype, so sánh và nháp template, HIS, export, compliance, audit log, PII log, tài khoản chờ duyệt, nhà nghiên cứu, thiết bị, bảo mật, 2FA, đặt lại mật khẩu hộ | không có trong spec |
| Lịch hẹn bệnh nhân, `syncPending` | không có trong spec |

## Khi backend thay đổi

```bash
cd backend && docker compose up -d --build   # chạy bản BE mới
npm run api:fetch && npm run api:types       # cập nhật type và services
npx tsc --noEmit                             # chỗ nào lệch contract sẽ báo lỗi ở đây
```

`npm run api:types` ghép `openapi.json` của backend với `scripts/api/design-overlay.json` (phần API Design có mà backend chưa có), và in ra mục nào của overlay xoá được vì backend đã làm xong.

Có API mới thì thêm mã API của nó vào `scripts/api/api-ids.json` rồi chạy lại `npm run api:types`. API mới chỉ có trong design thì khai báo vào overlay trước.
