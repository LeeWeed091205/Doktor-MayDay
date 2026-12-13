# Danh sách việc: nối backend và làm FE

Bộ task để nối `backend/` vào app và làm các màn còn thiếu. Mỗi task ghi sẵn API, file cần sửa, cách map dữ liệu, các bẫy đã biết và cách kiểm tra, để Claude làm đúng ngay lần đầu mà không phải dò cả repo.

- `RULES.md`: quy tắc chung. **Claude đọc file này trước mọi task.**
- `BE-requests.md`: việc cần backend làm. Phần lớn các chỗ bị chặn nằm ở đây.
- `2.0-quy-uoc-admin.md`: quy ước riêng cho các task admin (2.x, 5.x).

## Cách giao task cho Claude

Mỗi task mở **một phiên Claude mới** (hoặc gõ `/clear`). Phiên cũ còn ngữ cảnh của task trước, vừa tốn token vừa dễ làm lẫn. Dán câu sau, thay tên file:

```
Làm task docs/tasks/1.5-nhat-ky-uas7.md.
Đọc docs/tasks/RULES.md trước. Chỉ đọc những file task liệt kê; muốn xem API thì dùng `npm run -s api:show -- <mã API>`.
Xong thì chạy tsc và lint, cập nhật bảng trong docs/tasks/README.md, rồi báo cáo theo mục 6 của RULES.
```

Task nằm trong file có nhiều mục (giai đoạn 3, 4, 5) thì viết: `Làm mục 3.4 trong docs/tasks/3-bac-si-ho-so.md (đọc phần đầu file và mục 3.4).`

Mẹo để ít tốn token và ít lỗi:
- **Bật BE trước khi giao task** (`cd backend && docker compose up -d`), để Claude thử được ngay.
- Claude bắt đầu đọc `schema.ts`, `openapi.json`, `window_navigation_new.html` hay cả thư mục `backend/` thì dừng lại và nhắc nó dùng `api:show`.
- Đừng dán cả file vào chat. Đưa đường dẫn là đủ.
- Claude hỏi "có nên làm thêm X không" thì trả lời theo task. Việc ngoài task để task khác.
- Gặp việc của BE thì ghi vào `BE-requests.md` rồi làm tiếp phần còn lại, đừng chờ.

## Bảng việc

Trạng thái: `chưa` · `đang làm (tên)` · `xong` · `chặn (BE-x)`. Nhận task thì ghi tên vào cột "Người làm" rồi commit, để người khác không lấy trùng.

### Giai đoạn 0: Nền (xong)

Lớp gọi API sinh từ backend (`src/shared/api/services/`), refresh token, kiểm tra phiên lúc mở app, đăng nhập/đăng xuất/quên/đổi mật khẩu cho cả 3 vai trò, seed tài khoản thử. Chi tiết xem README gốc, mục "Lớp gọi API".

### Giai đoạn 1: Màn đã có, chỉ cần nối

(1.2 và 1.3 trong kế hoạch cũ đã gộp vào 1.1.)

| Task | File | Phụ thuộc | Độ khó | Người làm | Trạng thái |
|---|---|---|---|---|---|
| 1.1 Hồ sơ cá nhân 3 vai trò (C1) | `1.1-ho-so-ca-nhan.md` | — | dễ | | chưa |
| 1.4 Sàng lọc phản vệ (G6, G7) | `1.4-sang-loc-phan-ve.md` | — | TB | | chưa |
| 1.5 Nhật ký UAS7 (P1–P3) | `1.5-nhat-ky-uas7.md` | — | TB–khó | | chưa |
| 1.6 Bệnh nhân đăng ký (G5) | `1.6-dang-ky-benh-nhan.md` | — | TB, 1 màn mới | | chưa |

### Giai đoạn 2: Admin, màn đã có

| Task | File | Phụ thuộc | Độ khó | Người làm | Trạng thái |
|---|---|---|---|---|---|
| 2.1 Vai trò và ma trận quyền (A6, A7) | `2.1-vai-tro-ma-tran-quyen.md` | (BE-2, BE-7 khi thử) | khó, sửa màn | | chưa |
| 2.2 Tài khoản bác sĩ (A3, A5) | `2.2-tai-khoan-bac-si.md` | 2.1 | TB | | chưa |
| 2.3 Bệnh nhân (A4) | `2.3-benh-nhan-admin.md` | — | dễ | | chưa |
| 2.4 Tạo tài khoản | `2.4-tao-tai-khoan.md` | 2.1, 2.2 | khó | | chưa |

### Giai đoạn 3: Bác sĩ, hồ sơ bệnh án (`3-bac-si-ho-so.md`)

| Task | Phụ thuộc | Độ khó | Người làm | Trạng thái |
|---|---|---|---|---|
| 3.0 Chốt mô hình (trưởng nhóm) | — | quyết định | | chưa |
| 3.1 D1 Danh sách hồ sơ | 3.0 | TB, màn mới | | chưa |
| 3.2 Tab Bệnh nhân | BE-3 | — | | chặn (BE-3) |
| 3.3 D2 Tạo hồ sơ | 3.1, BE-3 | TB | | chặn (BE-3) |
| 3.4 D3 Chi tiết hồ sơ, D4 form CAP/MAN | 3.1 | rất khó, nên tách 3.4a/b/c | | chưa |
| 3.5 D5 Phiên khám, D6 Tổng quan | 3.4, 5.1 | TB | | chưa |
| 3.6 D6a–c Khám, sinh tồn, tổn thương | 3.5 | khó | | chưa |
| 3.7 D6e–g Cận lâm sàng, test, đơn thuốc | 3.5, 5.4 | khó | | chưa |
| 3.8 D7 Diễn biến tại nhà | — | TB | | chưa |
| 3.9 D8 Tệp đính kèm | 3.4 | TB | | chưa |

### Giai đoạn 4: Bệnh nhân (`4-benh-nhan.md`)

| Task | Phụ thuộc | Độ khó | Người làm | Trạng thái |
|---|---|---|---|---|
| 4.1 Đợt tổn thương, bản đồ, ảnh (P6–P10) | — | khó, màn mới | | chưa |
| 4.2 Hồ sơ của tôi (P11–P14) | BE-4 (một phần) | TB, màn mới | | chưa |
| 4.3 Lịch sử và chu kỳ UAS7 (P3, P4) | 1.5 | TB | | chưa |
| 4.4 Trang chủ bệnh nhân (P1) | 1.1, 1.5 | dễ | | chưa |

### Giai đoạn 5: Admin, màn mới (`5-admin-man-moi.md`)

| Task | Phụ thuộc | Độ khó | Người làm | Trạng thái |
|---|---|---|---|---|
| 5.1 Chi nhánh, phòng khám (A8, A9) | — | TB | | chưa |
| 5.2 Người, nhân viên, form bệnh nhân (A2, A5, A4) | 2.2, 2.3 | TB | | chưa |
| 5.3 Thêm/sửa/xoá vai trò (A6), quyền hạn (A10) | 2.1 | dễ | | chưa |
| 5.4 Danh mục y khoa (A11) | — | TB | | chưa |

## Thứ tự đề xuất và chia người

Làm được song song ngay từ đầu, không phụ thuộc nhau:

| Người | Chuỗi task | Vì sao gom như vậy |
|---|---|---|
| A | 1.1 → 1.5 → 4.4 → 4.3 | cùng `src/patient/api/home.ts`, tránh conflict |
| B | 1.4 → 1.6 → 4.1 | luồng bệnh nhân chưa đăng nhập, rồi màn mới |
| C | 2.1 → 2.2 → 2.4 → 5.3 | cùng `src/admin/api/users.ts` |
| D | 2.3 → 5.1 → 5.4 → 5.2 | admin màn mới. 5.1 và 5.4 tạo dữ liệu mà giai đoạn 3 cần |
| Trưởng nhóm | 3.0, rồi giao 3.1, 3.4, 3.8 | |

Giai đoạn 3 chỉ bắt đầu sau 3.0. 3.2 và 3.3 chờ BE-3.

## Giữ mock, chờ BE hoặc không có trong spec

| Phần FE | Lý do |
|---|---|
| Thông báo bác sĩ, hộp thư bệnh nhân, cài đặt thông báo, FCM | BE-5 |
| AAS7 (`/diary/aas7`), PROMs, mức độ hoạt động (D6d) | BE-5 |
| Khai báo bệnh án của bệnh nhân (`/record/step`, phần lâm sàng của intake) | BE-8 |
| Worklist, đồng bộ HIS, xung đột đồng bộ, template hồ sơ, `lookupHis` | không có trong spec (3.0 quyết định bỏ hay giữ) |
| Admin: tổng quan, chất lượng, an toàn, CDSS, bất thường | BE không có API thống kê |
| Admin: rules, endotype, template, HIS, export, compliance, audit log, PII log, tài khoản chờ duyệt, nhà nghiên cứu, thiết bị, bảo mật, 2FA, đặt lại mật khẩu hộ | không có trong spec |
| Lịch hẹn bệnh nhân, `syncPending` | không có trong spec |

## Khi backend thay đổi

```bash
cd backend && docker compose up -d --build   # chạy bản BE mới
npm run api:fetch && npm run api:types       # cập nhật type và services
npx tsc --noEmit                             # chỗ nào lệch contract sẽ báo lỗi ở đây
```

Có API mới thì thêm mã API của nó vào `scripts/api/api-ids.json` rồi chạy lại `npm run api:types`.
