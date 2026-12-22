# Checklist phân việc: nối backend và làm FE

File này là **nơi duy nhất** ghi ai làm gì và đã xong chưa. Nhận task thì điền tên; xong thì đánh `[x]` trong cùng PR với code. Mô tả kỹ thuật của từng task nằm trong file task (cột "File").

## Chia người

Nhóm có 5 người, chia 5 làn. Mỗi làn đi theo thứ tự từ trên xuống. Các làn gần như không đụng file của nhau, nên làm song song được ngay.

Ghép người dưới đây là **gợi ý**: 4 người đầu dựa theo lịch sử commit, lycalm chưa có commit nên nhận làn mới. Cả nhóm đổi lại nếu không hợp.

| Làn | Người | Phạm vi | Khối lượng |
|---|---|---|---|
| **A: Admin** | LeeWeed091205 (đã dựng các màn admin) | `src/admin/**`: 2.3, 5.4, 2.1, 2.2, 2.4, 5.3, 5.2 | ~14 điểm |
| **P: Bệnh nhân** | thuyhang511-lt (đã làm auth bệnh nhân) | `src/patient/**`: 1.5, 4.4, 4.3, 1.4, 1.6, 4.1 | ~13 điểm |
| **D: Hồ sơ bệnh án, điều phối** | NguyenDucManh | 0.5, 1.1, 3.1, 3.4a/b/c, review và merge | ~10 điểm + điều phối |
| **K: Phiên khám** | lycalm | 5.1, 3.8, 3.5, 3.6, 3.7, 3.9 | ~14 điểm |
| **B: Backend** | dinhngoctuyen4125 (đã đưa `backend/` vào) | `backend/**`, sinh lại API; sau đó 3.2, 3.3, 4.2 | việc BE + ~6 điểm |

Điểm: dễ = 1, trung bình = 2, khó = 3, rất khó = 5. Một điểm khoảng một phiên Claude (1–2 giờ, tính cả thử trên máy).

---

## Quy trình cho mỗi task (ai cũng theo)

1. **Nhận task:** điền tên vào task ở dưới, commit và push thẳng thay đổi nhỏ này (hoặc nhắn nhóm), để không ai lấy trùng.
2. **Tạo nhánh từ master mới nhất:**
   ```bash
   git switch master && git pull
   git switch -c task/1.5-uas7
   ```
3. **Bật BE:** `cd backend && docker compose up -d`. Lần đầu thì thêm `--build`, rồi chạy `npm run backend:seed` ở thư mục gốc.
4. **`.env` của riêng mình** (không commit): `EXPO_PUBLIC_API_URL=http://10.0.2.2:8080/api/v1` cho máy ảo Android, hoặc `http://<IP LAN>:8080/api/v1` cho điện thoại thật. Bản web chưa dùng được (BE-1).
5. **Mở phiên Claude mới** (`/clear`), dán prompt của task (ở dưới).
   - Task 3 điểm trở lên: bật **plan mode** trước (Shift+Tab), đọc kế hoạch Claude đưa ra, sửa nếu lệch, rồi mới cho làm.
6. **Tự thử trên máy ảo hoặc điện thoại**, cả hai chế độ: có `EXPO_PUBLIC_API_URL` và không có (mock).
7. **PR vào `master`:**
   - nhánh phải mới: `git fetch && git rebase origin/master`;
   - mô tả PR dán báo cáo cuối của Claude;
   - kèm ảnh chụp màn hình;
   - đánh `[x]` cho task trong file này, trong cùng PR.
8. **Người điều phối review và merge** theo mục "Review PR" ở cuối file.

### Mẹo để ít tốn token và ít lỗi

- **Một task, một phiên Claude.** Xong thì `/clear`. Không làm 2 task trong một phiên.
- Claude bắt đầu đọc `schema.ts`, `openapi.json`, `window_navigation_new.html`, cả thư mục `backend/`, hay đọc đi đọc lại một file thì bấm **Esc** và nhắc: "Dùng `npm run -s api:show`, chỉ đọc file task liệt kê."
- Claude hỏi một quyết định mà task chưa chốt thì đừng tự bịa: hỏi người điều phối, rồi ghi câu trả lời vào file task.
- Claude báo lỗi do BE (1005, thiếu API...) thì bảo nó ghi vào `BE-requests.md` rồi làm tiếp phần còn lại, đừng vá ở FE.
- Phiên quá dài (Claude bắt đầu quên) thì `/compact`. Hoặc commit phần đã xong, rồi mở phiên mới với prompt "Tiếp tục task X, đã xong: ..., còn: ...".

### Prompt mẫu

Mỗi task bên dưới có sẵn prompt riêng để dán. Mọi prompt đều theo khung này:

```
Làm task docs/tasks/<file>.
Đọc docs/tasks/RULES.md trước. Chỉ đọc những file task liệt kê; xem API bằng `npm run -s api:show -- <mã>`.
<ghi chú riêng của task>
Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, rồi báo cáo theo mục 6 của RULES.
```

---

## Việc của người điều phối (làm trước khi chia task)

- [x] Push lớp API, giai đoạn 0 và bộ task lên `master` (2026-12-13).
- [ ] Gửi `BE-requests.md` cho làn B. Ưu tiên **BE-2** (danh sách lỗi 1005), **BE-1** (CORS), **BE-7** (seed quyền).
- [x] Chốt **3.0** (mục 3.0 trong `3-bac-si-ho-so.md`): bỏ worklist, dựng màn hồ sơ theo D1–D8.
- [ ] Chốt 3 điểm còn treo:
  - 2.4: FE tạo mật khẩu tạm cho tài khoản mới;
  - 1.6: username là số điện thoại;
  - 4.1: lối vào màn tổn thương da đặt ở đâu.
- [ ] Hỏi design hoặc nhóm: BE-6 (thông tin nhân viên), BE-8 (bệnh nhân có tự khai báo bệnh án không), BE-9 (2FA admin).
- [x] Task **0.5**: cập nhật package Expo (bên dưới), làm **trước** khi cả nhóm bắt đầu, để không ai phải xử lý conflict `package-lock.json`.

### 0.5 Cập nhật package Expo theo SDK 58

`npx expo-doctor` báo 17 package thấp hơn bản SDK yêu cầu (chênh bản minor/patch). Người điều phối · 1 điểm.

- [x] 0.5 · Người làm: NguyenDucManh

```
Chạy `npx expo install --check` rồi `npx expo install --fix` để cập nhật các package Expo theo SDK 58. Không nâng SDK, không thêm package mới.
Sau đó chạy `npx expo-doctor`, `npx tsc --noEmit`, `npx expo lint`. Báo lại package nào đổi version và có lỗi gì không.
```

Thử app trên máy ảo: đăng nhập, mở vài màn của cả 3 vai trò.

---

## Làn A: Admin

Đọc kèm `2.0-quy-uoc-admin.md` cho mọi task của làn này.

- [x] **2.3 Danh sách bệnh nhân** (A4). 1 điểm · Người làm: NguyenDucManh (làm thay LeeWeed091205)
  Thay mock bằng `ADMIN_LIST_PATIENTS`, giữ kiểu hiển thị ẩn danh và bước nhập lý do khi xem thông tin cá nhân. Làm đầu tiên để quen quy ước admin.
  ```
  Làm task docs/tasks/2.3-benh-nhan-admin.md. Đọc docs/tasks/RULES.md và docs/tasks/2.0-quy-uoc-admin.md trước.
  Code gọi BE đặt trong src/admin/api/backend/patients.ts; trong users.ts chỉ thêm dòng rẽ nhánh. Khi thử danh sách phải gõ từ khoá (BE-2).
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **5.4 Danh mục y khoa** (A11, màn mới: Thuốc · Loại nghiệm pháp · Đặc điểm sẩn phù). 2 điểm · Người làm: NguyenDucManh (làm thay LeeWeed091205)
  Làm sớm, ngay sau 2.3. Làm xong thì nhập sẵn vài thuốc, để làn K kê đơn (3.7) có dữ liệu.
  Màn ở tab **Hệ thống → Danh mục y khoa** (chỉ hiện khi có URL). DB là của từng máy: ai cần thuốc để thử 3.7 thì tự thêm ở màn này (mã `CET10`, `LEV5`, `FEX180`, `DES5`, `OMA150`, `CSA25`, `PRED5`).
  ```
  Làm mục 5.4 trong docs/tasks/5-admin-man-moi.md (đọc phần đầu file và mục 5.4). Đọc docs/tasks/RULES.md và docs/tasks/2.0-quy-uoc-admin.md trước.
  Màn mới: dùng lại component trong src/admin/components, không dựng component mới nếu đã có cái tương tự.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **2.1 Vai trò và ma trận quyền** (A6, A7). 3 điểm · Người làm: NguyenDucManh (làm thay LeeWeed091205)
  Lưu quyền của vai trò đang lỗi do BE (BE-15); danh sách vai trò cần BE-2.
  Đổi `RoleId` sang id của BE. Màn chi tiết vai trò đổi từ ma trận hàng × 4 hành động sang checkbox theo nhóm quyền. Chuyển mock sang dạng mới.
  ```
  Làm task docs/tasks/2.1-vai-tro-ma-tran-quyen.md. Đọc docs/tasks/RULES.md và docs/tasks/2.0-quy-uoc-admin.md trước.
  Task này đổi type và màn: lập kế hoạch trước (danh sách file sẽ sửa, type mới), chờ tôi duyệt rồi mới code. Mock phải chạy được với type mới.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **2.2 Tài khoản bác sĩ: danh sách, chi tiết, sửa, khoá** (A3, A5). 2 điểm · Người làm: NguyenDucManh (làm thay LeeWeed091205)
  Phụ thuộc 2.1. Map `users` + `staff`. Ẩn các trường BE không có (chuyên khoa, email, 2FA...). Ẩn nút đặt lại mật khẩu khi có URL.
  ```
  Làm task docs/tasks/2.2-tai-khoan-bac-si.md. Đọc docs/tasks/RULES.md và docs/tasks/2.0-quy-uoc-admin.md trước.
  Code gọi BE đặt trong src/admin/api/backend/accounts.ts. Khi thử khoá tài khoản bác sĩ, thử xong phải mở khoá lại.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **2.4 Tạo tài khoản nhân viên**. 3 điểm · Người làm: NguyenDucManh (làm thay LeeWeed091205)
  Mật khẩu tạm do FE tạo (12 ký tự), hiện một lần ở màn kết quả, có nút sao chép.
  Phụ thuộc 2.2. Ba bước Người → Nhân viên → Tài khoản, không có transaction; "Thử lại" đi tiếp từ bước lỗi. Có mật khẩu tạm hiện một lần.
  ```
  Làm task docs/tasks/2.4-tao-tai-khoan.md. Đọc docs/tasks/RULES.md và docs/tasks/2.0-quy-uoc-admin.md trước.
  Lập kế hoạch trước (cách giữ tiến độ giữa các lần thử lại, màn kết quả có mật khẩu tạm), chờ tôi duyệt rồi mới code.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **5.3 Thêm, sửa, xoá vai trò; sửa quyền hạn** (A6, A10). 1 điểm · Người làm: NguyenDucManh (làm thay LeeWeed091205)
  ```
  Làm mục 5.3 trong docs/tasks/5-admin-man-moi.md (đọc phần đầu file và mục 5.3). Đọc docs/tasks/RULES.md và docs/tasks/2.0-quy-uoc-admin.md trước.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **5.2 Người, nhân viên, form bệnh nhân** (A2, A5, A4). 2 điểm · Người làm: NguyenDucManh (làm thay LeeWeed091205)
  ```
  Làm mục 5.2 trong docs/tasks/5-admin-man-moi.md (đọc phần đầu file và mục 5.2). Đọc docs/tasks/RULES.md và docs/tasks/2.0-quy-uoc-admin.md trước.
  Dùng lại map trong src/admin/api/backend/accounts.ts và patients.ts, không viết lại.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

## Làn P: Bệnh nhân

- [x] **1.5 Nhật ký UAS7** (P1–P3). 3 điểm · Người làm: thuyhang511-lt
  Đọc và ghi điểm UAS7 thật, tính tuần thứ Hai đến Chủ nhật từ danh sách điểm. Hiện câu "chưa có hồ sơ" khi BE trả 9994. AAS7 giữ mock.
  ```
  Làm task docs/tasks/1.5-nhat-ky-uas7.md. Đọc docs/tasks/RULES.md trước. Chỉ sửa getDiaryWeek, saveDiaryDay trong src/patient/api/home.ts và các màn task nêu.
  Trước khi thử, tạo hồ sơ MAN cho bệnh nhân seed theo mục "Dữ liệu để thử". Ngày tính theo giờ máy, không dùng toISOString().
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **4.4 Trang chủ bệnh nhân** (P1). 1 điểm · Người làm: thuyhang511-lt
  Phụ thuộc 1.1, 1.5. Thẻ UAS7 hôm nay (`scored_today`, ngày thứ mấy của chu kỳ), cảnh báo sàng lọc gần nhất.
  ```
  Làm mục 4.4 trong docs/tasks/4-benh-nhan.md (đọc phần đầu file và mục 4.4). Đọc docs/tasks/RULES.md trước.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **4.3 Lịch sử và chu kỳ UAS7** (P3, P4). 2 điểm · Người làm: thuyhang511-lt
  Biểu đồ bằng `react-native-svg` (không thêm thư viện), danh sách chu kỳ, tạo chu kỳ, hoàn thành hoặc huỷ chu kỳ.
  ```
  Làm mục 4.3 trong docs/tasks/4-benh-nhan.md (đọc phần đầu file và mục 4.3). Đọc docs/tasks/RULES.md trước.
  Dùng lại helper tính tuần và ngày đã viết ở task 1.5 trong src/patient/api/home.ts. Không thêm thư viện biểu đồ.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **1.4 Sàng lọc phản vệ và gọi cấp cứu** (G6, G7). 2 điểm · Người làm: thuyhang511-lt
  Ghi kết quả lên BE ở chế độ chạy nền. Quyết định nguy hiểm vẫn tính trên máy; lỗi mạng không được chặn việc gọi cấp cứu.
  ```
  Làm task docs/tasks/1.4-sang-loc-phan-ve.md. Đọc docs/tasks/RULES.md trước.
  Quan trọng: lỗi gọi BE không được chặn điều hướng hay nút gọi cấp cứu. session_id trong path là application_session_id (UUID), không phải screening_id.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **1.6 Bệnh nhân tự đăng ký** (G5, có màn mới `/intake/account`). 2 điểm · Người làm: thuyhang511-lt
  ```
  Làm task docs/tasks/1.6-dang-ky-benh-nhan.md. Đọc docs/tasks/RULES.md trước.
  Màn mới dùng lại ô mật khẩu và thông báo lỗi của src/doctor/pages/auth/new-password.tsx. Giới tính gửi "Nam"/"Nu", ngày sinh gửi YYYY-01-01.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **4.1 Đợt tổn thương, bản đồ vị trí, ảnh** (P6–P10, màn mới). 3 điểm · Người làm: thuyhang511-lt
  Nên tách 2 PR: (a) đợt tổn thương và vị trí, (b) ảnh và upload.
  ```
  Làm mục 4.1 trong docs/tasks/4-benh-nhan.md, phần (a) đợt và vị trí [hoặc: phần (b) ảnh và upload]. Đọc docs/tasks/RULES.md trước.
  Lập kế hoạch trước (route mới, component dùng lại từ /record/map và /record/photos), chờ tôi duyệt rồi mới code.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

## Làn D: Hồ sơ bệnh án (kèm điều phối)

- [x] **1.1 Hồ sơ cá nhân 3 vai trò** (C1). 1 điểm · Người làm: NguyenDucManh
  Làm đầu tiên: thêm `username` vào `Session`, mà làn A và P đều cần.
  ```
  Làm task docs/tasks/1.1-ho-so-ca-nhan.md. Đọc docs/tasks/RULES.md trước.
  Chỉ sửa getProfile, getMyProfile, getAdminProfile và các file task nêu. Trường BE không có thì cho thành optional và ẩn dòng.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **3.1 Danh sách hồ sơ: trang chủ bác sĩ** (D1). 2 điểm · Người làm: NguyenDucManh
  Sau khi 3.0 được chốt.
  ```
  Làm mục 3.1 trong docs/tasks/3-bac-si-ho-so.md (đọc phần "Quy ước riêng" và mục 3.1). Đọc docs/tasks/RULES.md trước.
  Module mới src/doctor/api/medical-records.ts, màn mới dưới src/doctor/pages/medical-record/. Không sửa worklist.ts hay records.ts.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **3.4a Chi tiết hồ sơ** (D3). 2 điểm · Người làm: NguyenDucManh
- [x] **3.4b Form bệnh án CAP** (D4: chẩn đoán cấp, nhiễm trùng, tiền sử, dị ứng). 2 điểm · Người làm: NguyenDucManh
- [x] **3.4c Form bệnh án MAN** (D4: chẩn đoán mạn, các đợt trước, tiền sử, dị ứng). 2 điểm · Người làm: NguyenDucManh
  3.4a làm trước, và để sẵn tab "Phiên khám" và "Tệp" (nội dung rỗng) cho làn K gắn vào.
  Một prompt cho mỗi phần (thay a, b, c):
  ```
  Làm mục 3.4, phần 3.4b (form CAP), trong docs/tasks/3-bac-si-ho-so.md (đọc phần "Quy ước riêng" và mục 3.4). Đọc docs/tasks/RULES.md trước.
  Field request dùng tên tiếng Việt theo type; xem từng API bằng api:show. Lập kế hoạch form (nhóm field, kiểu ô nhập) trước, chờ tôi duyệt.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

## Làn K: Phiên khám và các tab

Làn này làm phần trong một lần khám: tạo phiên, rồi các tab nhập liệu. Module mới: `src/doctor/api/exams.ts`, `src/doctor/api/catalogs.ts`. Màn chi tiết hồ sơ (3.4a) là của làn D. Làn K chỉ gắn nội dung vào tab "Phiên khám" (`src/doctor/components/medical-record/tabs/exams-tab.tsx`) và tab "Tệp" (`files-tab.tsx`) mà 3.4a để sẵn.

- [x] **5.1 Chi nhánh và phòng khám** (A8, A9, màn admin mới). 2 điểm · Người làm: lycalm
  Làm đầu tiên: phiên khám (3.5) cần phòng khám, mà DB seed chưa có. Làm xong thì tạo sẵn 1–2 phòng khám.
  ```
  Làm mục 5.1 trong docs/tasks/5-admin-man-moi.md (đọc phần đầu file và mục 5.1). Đọc docs/tasks/RULES.md và docs/tasks/2.0-quy-uoc-admin.md trước.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **3.8 Diễn biến tại nhà** (D7). 2 điểm · Người làm: lycalm
  Ghi chú: UAS7 và tổn thương đọc BE qua `patients.ts` (commit 169ba1b của LeeWeed091205); 3.8 thêm mục sàng lọc phản vệ vào tab "Tại nhà". AAS7 chờ BE-5.
  Không phụ thuộc 3.0. Màn đã có, chỉ đổi nguồn dữ liệu. Làm trong lúc chờ 3.0 và 3.4a.
  ```
  Làm mục 3.8 trong docs/tasks/3-bac-si-ho-so.md (đọc phần "Quy ước riêng" và mục 3.8). Đọc docs/tasks/RULES.md trước.
  Giữ giao diện src/doctor/pages/patient/*, chỉ đổi nguồn dữ liệu. Cách tính tuần UAS7 lấy theo task 1.5.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

- [x] **3.5 Phiên khám: danh sách và tổng quan** (D5, D6). 2 điểm · Người làm: lycalm
  Cần 3.4a (màn chi tiết hồ sơ có sẵn tab "Phiên khám" để gắn vào) và có phòng khám (5.1).
- [x] **3.6 Tab khám lâm sàng, sinh tồn, chi tiết tổn thương** (D6a–c). 3 điểm · Người làm: lycalm
- [x] **3.7 Tab cận lâm sàng, test kích thích, đơn thuốc** (D6e–g). 3 điểm · Người làm: lycalm
  Ghi chú (2026-12-15): phần FE xong và đã thử với BE. Còn bị chặn bởi BE-18 (tạo phiên khám), BE-19 (lưu D6a của hồ sơ MAN), BE-20 (kê đơn); D6d đã nối (2026-12-19, `/proms` và `/activity-assessments`).
  Phụ thuộc 3.5 và 5.4 (danh mục thuốc của làn A).
- [x] **3.9 Tệp đính kèm hồ sơ** (D8). 2 điểm · Người làm: lycalm
  Phụ thuộc 3.4a.

Prompt cho 3.5, 3.6, 3.7, 3.9 (thay số mục; task 3 điểm thì bật plan mode trước):
```
Làm mục 3.6 trong docs/tasks/3-bac-si-ho-so.md (đọc phần "Quy ước riêng" và mục 3.6). Đọc docs/tasks/RULES.md trước.
Code gọi BE đặt trong src/doctor/api/exams.ts; danh mục (thuốc, nghiệm pháp, sẩn phù, phòng khám) trong src/doctor/api/catalogs.ts. Không sửa worklist.ts hay records.ts.
Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
```

## Làn B: Backend

Sửa ở `backend/`. Sau mỗi thay đổi API, **chỉ làn B** chạy `npm run api:fetch && npm run api:types` và commit các file sinh ra trong **PR riêng**. Như vậy các file `generated/` và `services/` không bị conflict. Các làn FE không tự sinh lại.

**Từ 2026-12-19 nhóm chỉ làm FE.** Việc BE còn mở (BE-4, BE-5 phần AAS7, BE-6, BE-7 và các mục "chưa" trong `BE-requests.md`) là yêu cầu gửi nhóm BE, không giao cho ai trong nhóm. Tuyển vẫn là người chép bản BE mới vào `backend/` và sinh lại `generated/`, `services/` trong PR riêng.
- BE-11, BE-13, BE-15 do nhóm tự sửa trong `backend/`. Repo của nhóm BE vẫn chưa có (kiểm tra với `69d5562`, tối 2026-12-21), nên khi chép bản mới phải giữ lại (`backend-fixes.patch`). BE-20 thì BE đã tự sửa.

- [x] **BE-2** `keyword` rỗng làm danh sách lỗi 1005 (7 repository). Gấp, đang chặn làn A khi thử. · Người làm: dinhngoctuyen4125
  Xong 2026-12-15: ép kiểu `keyword` ở 7 repository, 7 endpoint danh sách trả 200 khi không có keyword. Backend bản mới (2026-12-19) sửa bằng `LikePatternUtils`; đã thử lại 7 danh sách, đều 200.
- [x] **BE-1** CORS cho bản web. · Người làm: dinhngoctuyen4125
  Xong 2026-12-19: `SecurityConfig` + `app.cors.allowed-origin-patterns`; preflight từ `http://localhost:8081` trả 200 kèm `Access-Control-Allow-Origin`.
- [ ] **BE-7** Seed đủ danh mục quyền và quyền mặc định cho từng vai trò. · Người làm: nhóm BE
  Chưa làm. Cần gửi nhóm BE (nhóm chỉ làm FE từ 2026-12-19).
- [x] **BE-3** API tìm và xem bệnh nhân cho bác sĩ (`GET /patients`, `GET /patients/{id}`). Mở khoá 3.2 và 3.3. · Người làm: dinhngoctuyen4125
  Xong phần tìm và xem: `GET /doctor/patients/search?q=` và `GET /doctor/patients/{patient_id}` (bản backend 2026-12-19 trả thêm `his_code`, `date_of_birth`, `current_record`; FE hiển thị mã HIS và ngày sinh). Chưa có tạo bệnh nhân và tra HIS cho bác sĩ: xem BE-21 trong `BE-requests.md`.
- [x] **BE-4** API "hồ sơ của tôi" cho bệnh nhân. · Người làm: nhóm BE
  Xong 2026-12-21 (`69d5562`): bệnh nhân gọi được `GET /medical-records`, chỉ thấy hồ sơ của mình; gửi id của người khác thì 1003.
- [ ] **BE-6** Thêm khoa/phòng, chức danh, mã nhân viên, email vào hồ sơ nhân viên (nếu nhóm chốt cần). · Người làm: nhóm BE
  Chưa làm.
- [x] **BE-5** Merge thông báo, làm controller AAS7, PROMs, mức độ hoạt động. Báo ngày dự kiến cho nhóm. · Người làm: nhóm BE (phần FE D6d: dinhngoctuyen4125)
  Một phần: thông báo đã có (`/notifications`, FE đã nối). PROMs (`/proms`) và mức độ hoạt động (`/activity-assessments`) đã có từ 2026-12-19, FE D6d đã nối (chỉ phiên khám MAN). AAS7 đã có và đã nối (7.7, 7.8). Thông báo khẩn có mức độ và đếm ngược: BE-22.
- [x] **BE-11, BE-13, BE-15, BE-20** (trong `BE-requests.md`, không nằm trong danh sách trên). · Người làm: dinhngoctuyen4125
  Xong 2026-12-15, đã gắn lại và thử lại bằng curl sau khi thay backend mới (2026-12-19): lọc điểm UAS7 theo ngày (BE-11), múi giờ `Asia/Ho_Chi_Minh` trong docker-compose (BE-13), lưu quyền của vai trò (BE-15), kê đơn gắn vào phiên khám (BE-20, thêm `exam_id` tuỳ chọn). BE-18 và BE-19 backend mới đã tự hết lỗi. Còn lại chưa làm: BE-8, BE-9, BE-10, BE-12, BE-14, BE-16, BE-17.

Prompt cho việc BE (Claude ở thư mục gốc repo):
```
Sửa mục BE-2 trong docs/tasks/BE-requests.md, ở backend/. Chỉ đọc các repository được nêu trong mục đó.
Sửa xong thì chạy lại BE (cd backend && docker compose up -d --build) và thử bằng curl như mục đó mô tả. Không đổi contract API.
```

Xong việc BE thì làn B làm tiếp các task FE dùng chính API mình vừa làm:

- [x] **3.2 Tab Bệnh nhân** (tìm và xem bệnh nhân). 2 điểm · Người làm: dinhngoctuyen4125
  Code đã nối (`src/doctor/api/patients.ts` gọi `/doctor/patients/**`). 2026-12-21: thêm tab "Bệnh nhân" (design D1 không có tab này) và sửa lỗi chạm vào kết quả ra trang trống: nay mở hồ sơ đang mở hoặc mới nhất, chưa có hồ sơ thì mở màn tạo hồ sơ. `tsc` và lint sạch; đã thử trên bản web với BE local, chưa thử mock và trên máy (7.10). Tạo bệnh nhân mới và lấy từ HIS chưa có API (BE-21): bản có backend báo lỗi tiếng Việt.
- [x] **3.3 Tạo hồ sơ** (D2). 2 điểm · Người làm: dinhngoctuyen4125
  Code đã nối: màn tạo hồ sơ có ô tìm bệnh nhân (tên, SĐT, mã) khi có URL, mock vẫn gõ ID. `tsc` và lint sạch; chưa thử trên máy (7.10).
- [x] **4.2 Hồ sơ của tôi** (P11–P14, chỉ xem). 2 điểm · Người làm: lycalm
  Đã làm ở đợt 2, trong 6.6 và 6.7. Prompt cũ:
  ```
  Làm mục 4.2 trong docs/tasks/4-benh-nhan.md (đọc phần đầu file và mục 4.2). Đọc docs/tasks/RULES.md trước.
  Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
  ```

Prompt cho 3.2 và 3.3: dùng prompt của 3.1 (làn D), thay số mục. Nhớ cập nhật mục 3.2 và 3.3 trong `3-bac-si-ho-so.md` theo API vừa làm ở BE-3.

---

## Đợt 3: làm theo API Design (từ 2026-12-20)

- **API Design là chuẩn.** Code theo design kể cả chỗ `backend/` chưa có; BE sẽ làm theo sau.
- Mô tả kỹ thuật từng task: `7-dot-3-theo-api-design.md`. Quy trình như cũ: nhánh riêng, PR vào `master`, đánh `[x]` trong cùng PR.
- Chia người dưới đây là **gợi ý** của Mạnh, cả nhóm đổi lại nếu không hợp.

Cập nhật tối 2026-12-21:
- **`backend/` đã là bản BE mới nhất** (`anhhoangtrung05/DrMayDayBackend`, nhánh `main`, commit `69d5562`), cộng 2 bản vá của nhóm mà repo BE chưa có (BE-11, BE-15). Mới so với bản trước: tạo hồ sơ không cần template, bệnh nhân xem được danh sách hồ sơ của mình, kê đơn phải có `exam_id`, và máy chủ tự ghi thông báo vào hộp thư (hẹn tái khám, nhắc trước một ngày, đơn thuốc mới, kết quả cận lâm sàng).
- **Sheet API Design cũng đổi** (18:22 ngày 2026-12-21): `exam_id` của đơn thuốc, `template_id` không bắt buộc, chi tiết hồ sơ không còn `record` lồng. App đã theo bản này.
- **Pull xong thì chạy:**
  1. `npm install` (có thêm `expo-notifications`);
  2. `cd backend && docker compose up -d --build`. Cập nhật app và BE cùng lúc: app cũ không kê đơn được với BE mới (thiếu `exam_id`), BE cũ chưa cho bệnh nhân tạo hồ sơ mạn. Dữ liệu cũ trên máy giữ nguyên, bảng mới được thêm tự động;
  3. `npm run backend:seed` rồi `npm run backend:seed:bulk`, chỉ khi DB còn trống: 31 bệnh nhân, có phiên khám đã hoàn tất, đang khám, báo cáo tái khám đã gửi.
- **Bỏ app điều dưỡng**: chỉ tập trung bệnh nhân và bác sĩ.
- **Chia lại:** 7.14 chuyển từ Huy sang Tuyển (Tuyển đã làm phần soạn câu hỏi, 6.11). Thêm **7.19** cho Tuyển: template của BE có câu hỏi phụ và lựa chọn "Không có" mà biểu mẫu của app chưa xử lý.

Còn lại (code của đợt 3 đã xong, chỉ còn thử trên điện thoại):

| Người | Việc còn lại | Điểm |
|---|---|---|
| dinhngoctuyen4125 (Tuyển) | hết việc (7.10 thử trên máy ảo Android) | 0 (đã xong 7) |
| thuyhang511-lt (Hằng) | hết việc (7.15 thử trên máy ảo Android) | 0 (đã xong 1) |
| NguyenDucManh (Mạnh) | 7.16 (thử trên điện thoại phần bác sĩ) | 2 (đã xong 3, làm thay 7.14, 7.17, 7.19) |
| lycalm (Ly) | hết việc; thử giúp 7.4, 7.5 trên điện thoại nếu rảnh | 0 (đã xong 4) |
| LeeWeed091205 (Huy) | hết việc; thử giúp phần bác sĩ (7.6, 7.8) trên điện thoại nếu rảnh | 0 |

**BE trả lời (tối 2026-12-21):** sẽ bỏ bắt buộc `template_id` khi tạo hồ sơ, sẽ mở `GET /medical-records` cho bệnh nhân, chưa gửi thông báo đẩy qua Firebase. Vì vậy 7.17 gọn lại (3 còn 2 điểm) và 7.18 tạm dừng, không tính điểm. Hai việc đầu đã có trong `69d5562`.

**Thứ tự:** 7.14, 7.17 và 7.19 đã xong (Mạnh làm thay Tuyển và Hằng, 2026-12-21), nên Huy làm 7.12 được ngay: biểu mẫu đã ẩn hiện câu hỏi phụ, màn tạo hồ sơ đã có. 7.10 và 7.15 đã thử trên bản web, chỉ còn điện thoại; đợi 7.4, 7.5, 7.12 merge rồi thử một lượt.

**Tránh conflict trong đợt 3:**
- `src/patient/pages/my-records/exam.tsx` (P13) và `[id].tsx` (P12): Ly sửa. Huy chỉ thêm một dòng mở màn khai báo ở P12 (7.12), nhắn Ly trước.
- `src/doctor/pages/medical-record/exam.tsx` (D6) và `tabs/home-tab.tsx`: chỉ Huy sửa.
- `src/doctor/api/record-forms.ts`, `record-form.tsx` và `src/patient/pages/my-records/create.tsx`: từ giờ chỉ Huy sửa (7.12). Pull `master` trước khi làm.
- Nhãn của báo cáo trước tái khám: `src/shared/constants/pre-visit-report.ts`, Huy đã tạo, Ly dùng lại.
- `scripts/api/design-overlay.json`: cần sửa thì nhắn Mạnh, sửa xong phải chạy `npm run api:types`.

- [x] **7.1 Mã phản hồi theo design**. 3 điểm · Người làm: NguyenDucManh
- [x] **7.2 Ghép API Design vào lớp API**. 2 điểm · Người làm: NguyenDucManh
- [x] **7.3 Trạng thái phiên khám bên bác sĩ, gắn điểm vào P13**. 1 điểm · Người làm: NguyenDucManh

  Xong 2026-12-20:
  - `tsc`, lint và `expo export --platform web` sạch.
  - Thử bằng script trên bản web (Chrome cỡ điện thoại). Docker không bật nên máy chủ là **bản giả trả lời theo design**, chưa phải BE thật:
    - bác sĩ: token hết hạn (1002) tự làm mới, nhãn trạng thái ở danh sách phiên khám, hoàn tất phiên khám, lưu thường, máy chủ chưa có `status`, tạo hồ sơ khi bệnh nhân đã có hồ sơ mở;
    - bệnh nhân: nhật ký khi chưa có hồ sơ mạn (409), điểm UAS7 và PROMs ở P13.
  - Mock: đăng nhập bác sĩ (sai và đúng mật khẩu), đổi mật khẩu sai mật khẩu hiện tại.
  - Chưa thử: BE local, VPS, Android, iOS; các màn admin, tổn thương và đăng ký sau khi đổi mã lỗi.

- [x] **7.4 Báo cáo trước tái khám của bệnh nhân** (B.9). 3 điểm · Người làm: lycalm
- [x] **7.5 Trạng thái phiên khám bên bệnh nhân**. 1 điểm · Người làm: lycalm

  Xong và đã merge 2026-12-21. `tsc` và lint không có lỗi mới; `expo export --platform web` chạy được.
  - 7.4: `src/patient/api/pre-visit-report.ts` (đọc, gửi, kiểm tra form; 404 là chưa gửi; 1005 thì đọc lại để biết đã khoá hay không gửi được), màn `src/patient/pages/my-records/pre-visit-report.tsx`, thẻ `src/patient/components/records/pre-visit-report-entry.tsx` gắn ở P13 sau "Kết luận và dặn dò" (chỉ MAN, đã hoàn tất, có ngày tái khám). Route `my-records/[id]/exams/[examId]/pre-visit-report`; file P13 chuyển thành `[examId]/index.tsx`. Mock: ba phiên mẫu (chưa gửi, đã gửi, đã khoá), mở từ `/dev/patient`.
  - 7.5: P13 có nhãn trạng thái và câu báo khi phiên còn `draft`. P12 đã có nhãn sẵn từ 7.3 (`VisitTimeline`).
  - Thẻ ở P13 ẩn khi chưa gửi mà bác sĩ đã mở phiên sau: BE trả 1005 cho báo cáo mới ở phiên cũ (đã thử với phiên 18 của `0911000006`).
  - Đã thử `src/patient/api/pre-visit-report.ts` bằng script với BE local (Docker, `backend:seed:bulk`), 22/22 đạt:
    - kiểm tra form và body gửi đi; mock: chưa gửi, đã gửi, đã khoá, lưu rồi đọc lại;
    - `0911000005` phiên 16: 404 thành form trống, gửi, đọc lại đủ câu trả lời và ngày tái khám, sửa sang "dùng đều" thì lý do, mô tả, câu hỏi được xoá;
    - `0911000006` phiên 19: đã khoá, gửi lại thì ra chỉ xem; phiên 20 (`draft`): BE trả `status: "draft"`, gửi bị từ chối;
    - `0911000007` phiên 25 (hồ sơ đã đóng): báo không gửi được; xem báo cáo của bệnh nhân khác: 1003.
  - Dữ liệu seed khác mô tả của task: `0911000005` không có báo cáo khoá hay phiên 4, phiên duy nhất của `0912345678` là `draft`. Dùng các tài khoản ở trên.
  - Sau khi merge, thử giao diện trên bản web (Chrome cỡ điện thoại) với BE thật, đều đạt: phiên đang khám, thẻ ở P13, form trống, câu phụ, gửi, sửa, bị khoá, bị khoá trong lúc đang viết, bác sĩ đọc báo cáo ở phiên sau; mock ba phiên mẫu. Màn báo cáo thêm phần đẩy lên khi mở bàn phím. Chưa thử trên điện thoại (7.15).
- [x] **7.6 Bác sĩ xem báo cáo trước tái khám**. 2 điểm · Người làm: LeeWeed091205

  Code xong (2026-12-20), `tsc` và lint sạch. Code: `src/shared/constants/pre-visit-report.ts` (nhãn dùng chung với 7.4), `src/doctor/api/pre-visit-report.ts` (`getPreviousVisitReport`: lấy phiên liền trước theo `visit_number`, 404 thành "chưa gửi"), thẻ `pre-visit-report-card.tsx` gắn vào `exam.tsx` (chỉ hồ sơ MAN, phiên đầu không hiện). Nhãn tiếng Việt chưa có nguồn xác nhận (design và overlay chỉ ghi giá trị `slug`): `tu_dung_thuoc` đang để "Tự ngưng thuốc", suy từ việc lý do chỉ bắt buộc khi chọn nó; nhờ nhóm đối chiếu với sheet B.9 trước khi 7.4 dùng. Đã thử trên bản web với máy chủ giả trả lời theo design (2026-12-21): có báo cáo, 404, phiên đầu. Chưa thử hồ sơ CAP. BE: không có file Java nào trong `BE/` nhắc `pre-visit-report` (đã có BE-25), `GET /exams/{id}/pre-visit-report` trên container đang chạy trả 500 (mã 1012) với phiên 11; hồ sơ seed mới có phiên 1 nên chưa có phiên "lần N" để thử.
- [x] **7.7 Nhật ký AAS7 của bệnh nhân bằng API thật**. 3 điểm · Người làm: dinhngoctuyen4125

  Xong 2026-12-21, `tsc` và lint sạch. Code: `src/patient/api/aas7.ts`, `src/patient/pages/diary/aas7.tsx` (thêm câu `overall_severity`, mở lại trong ngày thì sửa bản ghi cũ). Thêm đường vào AAS7 ở màn Nhật ký UAS7 (trước đó không màn nào dẫn tới), hiện cho mọi bệnh nhân vì app chưa biết ai có phù mạch. Đã đổi sang tên hàm của BE mới (7.16). Đã thử trên bản web: mock, và BE local với API AAS7 giả lập theo design (tạo, sửa, 409, lỗi rồi thử lại). Chưa thử với BE thật và trên máy.
- [x] **7.8 Bác sĩ xem nhật ký AAS7**. 2 điểm · Người làm: LeeWeed091205

  Code xong (2026-12-20), `tsc` và lint sạch. Code: `src/doctor/api/aas7.ts` (`getAas7Week`, 7 ngày gần nhất, nhánh mock có 5/7 ngày), thẻ "Nhật ký AAS7" trong `home-tab.tsx` (không có bản ghi thì không hiện thẻ). Đã thử trên bản web với máy chủ giả trả lời theo design (2026-12-21): có dữ liệu, rỗng, lỗi rồi thử lại. Chưa thử mock. BE: không có file Java nào trong `BE/` nhắc `aas7-scores`, và `GET /aas7-scores/patient/{id}` trên container đang chạy trả 500 (mã 1012); chưa xác nhận container có phải bản mới nhất. Bản có URL sẽ hiện thẻ lỗi có nút thử lại cho tới khi BE làm xong.
- [x] **7.9 Mã HIS khi đăng ký, gửi đủ trường bắt buộc của design**. 1 điểm · Người làm: NguyenDucManh (làm thay thuyhang511-lt)

  Xong 2026-12-20:
  - `tsc`, lint và `expo export --platform web` sạch.
  - Luồng đăng ký (BN-10, BN-11, tạo tài khoản) thử trên bản web với máy chủ giả trả lời theo design.
  - Body của các lời gọi đã sửa được đối chiếu bằng script với trường bắt buộc của design: đăng ký, UAS7, sàng lọc, test kích thích, đơn thuốc, chỉ dẫn ngừng thuốc, tạo câu hỏi.
  - Chưa thử: BE local, VPS, Android, iOS; chưa bấm trên màn UAS7, sàng lọc, test kích thích, đơn thuốc và biểu mẫu sau khi sửa.

- [x] **7.10 Thử trên máy các màn của đợt 2** (3.2, 3.3, 6.11, 6.13, 6.15, 6.16). 1 điểm · Người làm: dinhngoctuyen4125

  Bản web (Chrome cỡ điện thoại) với BE thật, Mạnh thử thay 2026-12-21, đều đạt:
  - 3.2: tìm theo tên, theo số điện thoại, không có kết quả; mở bệnh nhân có hồ sơ và chưa có hồ sơ.
  - 3.3: tạo hồ sơ cấp từ tab Bệnh nhân; tìm bệnh nhân ngay trong màn; bệnh nhân đã có hồ sơ mở thì báo đúng.
  - 6.11: thêm, sửa, xoá mục và câu hỏi. 6.13: "Hồ sơ chờ xử lý" khớp với API. 6.15: bác sĩ nhập PROMs, bệnh nhân thấy ở phiên khám. 6.16: tab Tổng quan của D3 có đủ trường mới.
  - Nhật ký AAS7 (7.7): tạo và sửa trong ngày.

  Mock: các màn bệnh nhân và admin như cũ. **Lỗi có từ trước, chưa sửa:** không có URL thì tab "Hồ sơ" của bác sĩ báo "Không tải được danh sách hồ sơ" (danh sách này không có mock), và lời chào hiện "BS. BS.".

  **Đã sửa một lỗi chung:** hộp thoại xác nhận (`showAlert`) mở lần thứ hai trở đi vẫn hiện nội dung và chạy hành động của lần đầu, ở mọi màn dùng nó. Lý do và cách tránh: RULES mục 2.

  2026-12-21, **máy ảo Android** (Expo Go 58, BE local bằng Docker), đều đạt, không phải sửa code. Chưa thử trên điện thoại thật; chế độ mock chưa thử trên máy ảo.
  - 3.2: tìm theo tên, theo số điện thoại, không có kết quả; mở bệnh nhân có hồ sơ và chưa có hồ sơ (ra màn tạo hồ sơ).
  - 3.3: tạo hồ sơ cấp, tìm bệnh nhân ngay trong màn; tạo lần hai thì báo đã có hồ sơ.
  - 6.11: thêm, sửa, xoá mục và câu hỏi. 6.13: số liệu hiện đủ. 6.15: bác sĩ nhập PROMs, bệnh nhân thấy ở phiên khám. 6.16: tab Tổng quan của D3 có đủ trường.
  - Máy ảo không gọi được BE qua `10.0.2.2` thì chạy `adb reverse tcp:8080 tcp:8080` và đặt `EXPO_PUBLIC_API_ANDROID_REVERSE=1` khi chạy Expo.
- [x] **7.11 Bệnh nhân sửa thông tin cá nhân**. Đã có sẵn từ 2026-12-14 (LeeWeed091205), giao nhầm nên bỏ, không tính điểm. Đã thử lại trên bản web với BE local (2026-12-21).
- [x] **7.12 Bệnh nhân tự khai báo vào hồ sơ** (biểu mẫu động). 3 điểm · Người làm: dinhngoctuyen4125 (làm thay LeeWeed091205)

  Xong 2026-12-21, `tsc` và lint sạch. Màn `my-records/[id]/form` (`src/patient/pages/my-records/declaration.tsx`) dùng lại `RecordForm` với `audience="patient"`; lối vào "Khai báo của bạn" ở P12; tạo xong hồ sơ cấp thì mở thẳng màn này. Đã thử trên bản web với BE local: tạo hồ sơ cấp, điền, tải ảnh, lưu, mở lại; bác sĩ xem được câu trả lời. Sau khi merge, thử thêm: mẫu có cả mục của bác sĩ (bệnh nhân không thấy, không ghi đè), hồ sơ bị đóng trong lúc đang điền, hồ sơ mạn không có mẫu, người khác không ghi được. Chưa thử trên điện thoại (7.15).
- [x] **7.13 API điều dưỡng theo lớp API chung**. 1 điểm · Người làm: NguyenDucManh

  Xong 2026-12-21. Thử trên bản web với BE local và máy chủ giả trả lời theo design: danh sách, chi tiết hồ sơ, phiên khám, sinh hiệu, test kích thích, cá nhân. Để mở được các màn này phải tạm bỏ cổng điều dưỡng và dùng tài khoản bác sĩ, vì chưa tài khoản nào vào được app điều dưỡng. **Sau đó nhóm bỏ app điều dưỡng**, đã xoá `src/nurse/`; phần còn dùng là `src/shared/api/profile.ts` gọi qua hàm sinh.

- [x] **7.14 Đổi thứ tự mục và câu hỏi của template**. 1 điểm · Người làm: NguyenDucManh (làm thay dinhngoctuyen4125)

  Xong 2026-12-21, `tsc` và lint sạch. Nút lên và xuống cạnh từng mục, từng câu ở thẻ "Cấu trúc"; hàm `moveSection`, `moveQuestion` trong `template-editor.ts`. Đổi chỗ là hai lời gọi; lời gọi sau lỗi thì báo và đọc lại template. Các câu trùng số thứ tự thì đánh số lại từ 1. Thử trên bản web với BE thật: đổi mục, đổi câu đã có câu trả lời (lựa chọn, câu cha, "bắt buộc" giữ nguyên), mục bị người khác xoá giữa chừng.

- [x] **7.15 Thử trên máy phần bệnh nhân**. 1 điểm · Người làm: thuyhang511-lt

  Bản web với BE thật, Mạnh thử thay 2026-12-21, đều đạt: sàng lọc không có dấu hiệu, có dấu hiệu rồi đăng nhập (cảnh báo hiện ở "Hôm nay"); sửa điểm UAS7 của hôm nay và của một ngày trong chu kỳ; đăng ký với mã HIS; hai màn sửa thông tin cá nhân; AAS7; tạo hồ sơ (7.17). Bản Android đóng gói được, chưa chạy trên máy.
  Android (emulator Medium_Phone), Hằng thử 2026-12-22, với BE deploy và mock: sàng lọc có và không có dấu hiệu, đăng ký với mã HIS, tạo hồ sơ CAP rồi khai báo (7.12, 7.17), tạo hồ sơ MAN, sửa điểm UAS7 hôm nay và trong chu kỳ, AAS7 (7.7), hai màn sửa thông tin cá nhân (7.11): **đạt**.
  - 7.4 và 7.5 (2026-12-22, BE local từ `backend/` với dữ liệu mẫu, bệnh nhân 0911000004 và 0911000005; BE deploy đã có đủ API nhưng không tạo dữ liệu thử trên máy chủ chung): nhãn "Đã hoàn tất" và "Đang khám" ở danh sách và chi tiết, phiên đang khám có câu báo; thẻ "Làm báo cáo"; để trống thì báo lỗi, câu "Vì sao?" hiện đúng lúc; gửi, mở lại ("Đã gửi lúc… Bạn vẫn sửa được"), sửa và gửi lại; báo cáo đã khoá chỉ xem: **đạt**. Thẻ "Trả lời B.9 trước tái khám" ở "Hôm nay" chỉ có ở mock, đúng với code.
  - Đã sửa (nhánh `task/7.15-phone-test`): đang đăng nhập, mở màn cấp cứu từ cảnh báo ở "Hôm nay" rồi bấm kết thúc cuộc gọi thì bị đưa ra màn sàng lọc. Nay đã đăng nhập thì quay lại, chưa đăng nhập thì về màn chào (`src/patient/pages/emergency.tsx`).
  - Lỗi mock, chưa sửa: tab Tôi, "Sửa thông tin cá nhân" và "Thông tin hành chính y tế" báo "Máy chủ không phản hồi" khi không có URL, vì `src/shared/api/profile.ts` không có nhánh mock. Với BE thì chạy đúng.
  - Lỗi nhỏ, chưa sửa: tab Tôi tải lỗi thì chỉ có "Thử lại", không có "Đăng xuất" (kẹt khi đổi từ mock sang BE mà còn phiên mock); biểu tượng đè lên nhãn "Đang xử lý" ở thẻ hồ sơ; ảnh đại diện mặc định có hai nút máy ảnh chồng nhau.
  - Góp ý UX cho nhóm: màn chào chưa có lối rõ cho người chưa có tài khoản (phải qua "Kiểm tra dấu hiệu nguy hiểm" hoặc "Tôi đã có tài khoản" mới tới "Tạo hồ sơ"); màn đăng nhập không có nút quay lại.
- [ ] **7.16 Thử trên máy phần bác sĩ, gửi BE, sinh lại API theo BE mới**. 2 điểm · Người làm: NguyenDucManh

  2026-12-21, bản web (Chrome cỡ điện thoại):
  - Với **BE local**: sửa điểm UAS7 một ngày; test kích thích (lưu phần ngừng thuốc, thêm, sửa, xoá kết quả); đơn thuốc (kê, sửa); chỉ dẫn ngừng thuốc; hoàn tất phiên khám khi BE chưa có `status`; thêm câu hỏi vào template; sửa thông tin cá nhân và thông tin hành chính của bệnh nhân.
  - Với máy chủ giả trả lời theo design: hoàn tất phiên khám, thẻ 7.6 và 7.8.
  - Đã sửa: nhập ngưỡng mà thiếu đơn vị, hoặc nhập cả ngưỡng số lẫn ngưỡng chữ, thì app báo tiếng Việt thay vì hiện câu tiếng Anh của BE; "chưa có test kích thích" nhận theo mã 1004 như design, không dựa vào câu chữ của BE.

  Sinh lại API theo BE mới (2026-12-21), lấy từ tài liệu API của máy chủ của thầy:
  - Hàm AAS7 đổi tên theo BE: `createAasScore`, `updateAasScore`, `listAasScores`. Đã sửa 7.7 và 7.8.
  - `design-overlay.json` không còn khai API nào, chỉ giữ trường bắt buộc, giá trị cho phép và `record` lồng của chi tiết hồ sơ.
  - Thử lại trên bản web với máy chủ giả trả lời theo design: 7.3, 7.6, 7.7 (tạo, sửa, trùng ngày), 7.8, lưu và hoàn tất phiên khám sau khi quay lại từ "Khám lâm sàng"; mock của bác sĩ và bệnh nhân. Bản Android đóng gói được (`expo export -p android`), chưa chạy trên máy.

  Đưa BE mới vào `backend/` và thử với **BE thật** chạy trên máy (tối 2026-12-21):
  - Test của BE chạy trong Docker, có Postgres, Redis và MinIO: 1566 test, không lỗi (13 test tự bỏ qua).
  - DB trống: tạo được từ đầu, nạp được `backend:seed`, `seed:forms`, `seed:notifications`, `seed:bulk`. Bản sao của DB cũ: nâng cấp được, dữ liệu còn nguyên.
  - API sinh lại từ bản này giống hệt bản đang dùng, nên không đổi gì ở `src/shared/api/`.
  - Bản web, bác sĩ: nhãn trạng thái phiên khám, hoàn tất phiên khám, thẻ báo cáo trước tái khám (có, chưa gửi, vừa gửi), AAS7 và UAS7 ở "Diễn biến tại nhà", sửa điểm UAS7, test kích thích, đơn thuốc, chỉ dẫn ngừng thuốc, biểu mẫu `CAP_TU_KHAI`.
  - Bản web, bệnh nhân: đăng ký với mã HIS (kể cả trùng số điện thoại), nhật ký AAS7 (tạo rồi sửa trong ngày), ngày đầu của nhật ký UAS7, hồ sơ, phiên khám, đơn thuốc, sửa thông tin cá nhân.
  - Bản web, admin: thêm câu hỏi vào template, lưu quyền của vai trò, các danh sách.
  - Gọi thẳng API: sàng lọc phản vệ có và không có dấu hiệu, bệnh nhân tự tạo hồ sơ CAP và MAN, ghi khai báo, gửi báo cáo trước tái khám.
  - Không phải sửa gì ở app. `scripts/dev-seed-bulk.sql` thêm trạng thái phiên khám và báo cáo tái khám để thử 7.4, 7.5.

  Nhận bản BE `69d5562` (tối 2026-12-21):
  - Chép vào `backend/`, giữ 2 bản vá BE-11, BE-15; sinh lại API; bỏ `record` lồng khỏi overlay, bỏ ép kiểu trong `createFormRecord`.
  - **Kê đơn gửi thêm `exam_id`**: BE và sheet mới đều bắt buộc, thiếu thì bị 1001. Đơn mới thuộc phiên khám đang mở; danh sách vẫn gồm mọi đơn của hồ sơ, đơn của phiên đang mở ghi "Phiên này".
  - Test của BE trong Docker: 1310 test đơn vị và 61 test tích hợp (biểu mẫu, thông báo, tổn thương) đều đạt.
  - Bản web với BE thật: thử lại toàn bộ các luồng đã thử trước đó của bác sĩ, bệnh nhân, admin, thêm hồ sơ mạn và hộp thư (đơn thuốc mới, đổi lịch tái khám), đều đạt. Bản Android đóng gói được.

  Còn lại: thử trên Android và iPhone; gửi `BE-requests.md` và `backend-fixes.patch` cho nhóm BE.

- [x] **7.17 Bệnh nhân tự tạo hồ sơ** (CAP, MAN). 2 điểm · Người làm: NguyenDucManh (làm thay thuyhang511-lt)

  Xong 2026-12-21, `tsc` và lint sạch. Màn `src/patient/pages/my-records/create.tsx` (`/my-records/new`), API `src/patient/api/create-record.ts`. Lối vào: thẻ "Khai báo bệnh" ở "Hôm nay" (chỉ hiện khi không có hồ sơ mở), nút ở "Hồ sơ của tôi". Danh sách "Hồ sơ của tôi" lấy từ `GET /medical-records`, máy chủ cũ trả 1003 thì dùng lịch sử khám như trước.

  Thử trên bản web với hai BE:
  - **BE hiện tại:** tạo được hồ sơ cấp. Hồ sơ mạn bị từ chối vì BE còn bắt buộc `template_id`: app báo liên hệ phòng khám. Hồ sơ vừa tạo chưa hiện trong danh sách cho tới lần khám đầu.
  - **Bản BE tạm trên máy, sửa thêm đúng hai thứ BE đã hứa** (không đưa vào repo): tạo hồ sơ mạn, danh sách có hồ sơ chưa khám, đã có hồ sơ mở, hồ sơ bị huỷ rồi khai báo lại, mẫu khai báo bị tắt.

  Tối 2026-12-21, với BE thật `69d5562`: tạo được hồ sơ mạn, danh sách có hồ sơ chưa khám, tạo xong hồ sơ cấp thì mở thẳng màn khai báo (7.12). Hết việc.

- [ ] **7.18 Thông báo đẩy (Android)**. 2 điểm · Người làm: NguyenDucManh · **Tạm dừng**: BE xác nhận chưa gửi qua Firebase thật (BE-30)

  Code xong 2026-12-21, `tsc` và lint sạch: `src/shared/push/`, gắn vào tab của bác sĩ và bệnh nhân. Logic thử bằng script với `expo-notifications` giả: xin quyền một lần, gửi token một lần, bấm thông báo mở hộp thư, từ chối quyền, thiếu file Firebase, đăng xuất rồi đăng nhập tài khoản khác. **Chưa chạy trên điện thoại và chưa nhận thông báo thật**: cần `google-services.json` và bản build riêng (development build).

- [x] **7.19 Câu hỏi phụ và lựa chọn "Không có" trong biểu mẫu**. 2 điểm · Người làm: NguyenDucManh (làm thay dinhngoctuyen4125)

  Xong 2026-12-21, `tsc` và lint sạch. Hàm thuần `visibleQuestionIds`, `toggleChoice` trong `record-forms.ts`; Huy dùng lại được cho màn của bệnh nhân. Mục chỉ còn câu đang ẩn thì ẩn cả mục. Câu phụ dạng ảnh đang ẩn thì ảnh cũ vẫn giữ. Thử trên bản web với BE thật: câu phụ hai tầng, câu phụ bắt buộc đang ẩn, câu cha dạng `checkbox`, đổi câu trả lời thì BE xoá câu cũ, và câu thật `CAP_A7_CHI_TIET`.

Prompt cho task đợt 3 (thay số mục):
```
Làm mục 7.4 trong docs/tasks/7-dot-3-theo-api-design.md (đọc phần đầu file, mục "Gọi API mà backend chưa có" và mục 7.4). Đọc docs/tasks/RULES.md trước.
API Design là chuẩn: xem API bằng `npm run -s api:show -- <mã>`, kể cả API mà backend chưa có. Nhánh mock phải chạy đủ các trạng thái.
Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
```

---

## Đợt 2: hoàn thiện Bệnh nhân và Admin (từ 2026-12-19)

**Tình trạng 2026-12-20:** đã merge vào `master` nhánh của Ly (6.6, 6.7, 6.8) và của Tuyển (6.11, 6.13, 6.15, 6.16, 3.3). 6.1–6.5 của Hằng merge ngày 2026-12-21 (PR #15–#21).

- **Bác sĩ:** LeeWeed091205 đã nối hết API, trừ các chỗ BE đang lỗi. Đã merge vào `master` ngày 2026-12-19.
- **Điều dưỡng:** tạm dừng.
- Đợt này làm nốt **bệnh nhân** và **admin**. Mô tả kỹ thuật từng task: `6-dot-2-benh-nhan-admin.md`.

Mỗi người 8 điểm (cách tính điểm như đầu file). Quy trình như cũ: nhánh riêng, PR vào `master`, đánh `[x]` trong cùng PR.

| Người | Việc | Điểm |
|---|---|---|
| NguyenDucManh (Mạnh) | Admin: 6.9, 6.10 (template), 6.12 (tài khoản), 6.14 (màn chưa có API); review và merge | 3 + 2 + 2 + 1 = 8 |
| dinhngoctuyen4125 (Tuyển) | Admin: 6.11 (soạn mục, câu hỏi), 6.13 (tổng quan); bác sĩ: 6.16 (trường mới của bệnh nhân); bệnh nhân: 6.15 (điểm phiên khám) | 3 + 2 + 2 + 1 = 8 |
| lycalm (Ly) | Bệnh nhân: 6.6, 6.7, 6.8 (hồ sơ, phiên khám, đơn thuốc, tệp) | 3 + 3 + 2 = 8 |
| thuyhang511-lt (Hằng) | Bệnh nhân: 6.1 (hộp thư), 6.2 (tài khoản), 6.3 (sửa vị trí), 6.4 (màn chưa có API), 6.5 (thử lại) | 2 + 2 + 1 + 2 + 1 = 8 |

**Chia lại (tối 2026-12-19), sau khi master nhận backend mới (`bf91180`):** nhóm chỉ làm FE, nên BE-4 và BE-7 (3 điểm của Tuyển) chuyển thành yêu cầu gửi nhóm BE. Backend mới có PROMs, mức độ hoạt động và thêm trường cho `/doctor/patients/{id}`, sinh ra hai task FE: 6.15 và 6.16, giao cho Tuyển (Tuyển đã nối D6d phía bác sĩ). Phần của Mạnh, Ly, Hằng giữ nguyên số điểm. Mô tả ở cuối `6-dot-2-benh-nhan-admin.md`.

**Thứ tự:** 6.9, 6.12, 6.14 của Mạnh đã xong, nên 6.11 (Tuyển), 6.2 và 6.4 (Hằng) làm được ngay. 6.6 của Ly không chờ BE-4. 6.15 làm component trước, rồi gắn vào P13 khi 6.7 có màn. Ai chờ thì làm task không phụ thuộc trước.

**Tránh conflict trong đợt 2:**
- `src/patient/api/home.ts`: chỉ Hằng sửa. Code mới của Ly (6.6–6.8) đặt trong `src/patient/api/my-records.ts`; trong `home.ts`, Ly chỉ đổi `getMyRecords` thành một dòng rẽ nhánh.
- `src/admin/api/templates.ts` là của Mạnh. Code của Tuyển (6.11) nằm trong `src/admin/api/backend/template-editor.ts`.
- `src/admin/api/overview.ts` và màn tổng quan: chỉ Tuyển sửa (6.13). Task 6.14 không đụng màn tổng quan.
- `src/doctor/api/*`: chỉ import để dùng lại. Cần chuyển hàm sang `src/shared/` thì ghi rõ trong PR, sửa import của bác sĩ trong cùng PR. Ngoại lệ: 6.16 của Tuyển sửa `src/doctor/api/patients.ts`, `src/doctor/pages/medical-record/detail.tsx` và `tabs/overview-tab.tsx`.
- Màn P13 là của Ly (6.7). Code của 6.15 nằm trong file riêng (`src/patient/api/exam-scores.ts`, `src/patient/components/records/exam-scores-card.tsx`); Ly chỉ thêm một dòng gắn component.
- `src/routes.ts`: conflict chỉ là dòng thêm vào, giữ cả hai bên.

### Mạnh (NguyenDucManh): admin

- [x] **6.9 Template: danh sách, chi tiết, xem trước** (AD-30, AD-31, AD-32). 3 điểm · Người làm: NguyenDucManh
- [x] **6.10 Template: tạo, sửa, bật/tắt, xoá**. 2 điểm · Người làm: NguyenDucManh
- [x] **6.12 Đổi mật khẩu dùng chung, vô hiệu tài khoản, chi tiết quyền**. 2 điểm · Người làm: NguyenDucManh
- [x] **6.14 Màn admin chưa có API** (ẩn khi có URL, component `NotOnServer`). 1 điểm · Người làm: NguyenDucManh

  Xong 2026-12-19. Đã thử với BE local (Docker), cả có URL và mock, trên web (Chrome cỡ điện thoại):
  - Template: danh sách và lọc, chi tiết, xem trước theo bệnh nhân và bác sĩ, tạo (lỗi bỏ trống, mã trùng), sửa, bật/tắt, xoá, xoá bị từ chối khi đã có hồ sơ.
  - Đổi mật khẩu: bác sĩ và admin. Sai mật khẩu hiện tại thì báo lỗi; đổi thật rồi đổi lại; màn "Đã đổi mật khẩu" về đúng màn đăng nhập.
  - Màn chưa có API: có URL thì hiện `NotOnServer`, mock thì vẫn hiện dữ liệu giả.
  - `tsc`, lint và `expo export --platform android` sạch.
  - Không thêm vô hiệu tài khoản và chi tiết quyền: BE trùng với chức năng đã có (lý do ở mục 6.12 của file task).
  - Mã lỗi 409 của BE cho template thiếu `error_key`: BE-23.
  - Cho người khác: 6.2 và 6.4 (Hằng) dùng được `ChangePasswordScreen` và `NotOnServer`; 6.11 (Tuyển) gắn vào thẻ "Cấu trúc" của màn chi tiết; 6.13 (Tuyển) phải đưa tab Tổng quan trở lại (xem file task).

### Tuyển (dinhngoctuyen4125): admin, bác sĩ và điểm phiên khám

- [x] **6.11 Template: soạn mục và câu hỏi**. 3 điểm · Người làm: dinhngoctuyen4125
  Code xong (2026-12-20), `tsc` và lint sạch; API mục và câu hỏi đã thử bằng script trên BE local (tạo, sửa, đổi loại, xoá, mã trùng, câu hỏi `label` bắt buộc). Chưa thử màn trên máy và chưa kiểm tra bên bác sĩ (7.10). Code: `src/admin/api/backend/template-editor.ts`, gắn vào thẻ "Cấu trúc" của màn chi tiết; chưa có nút đổi thứ tự mục và câu hỏi.
- [x] **6.13 Tổng quan admin bằng số liệu thật** (AD-10). 2 điểm · Người làm: dinhngoctuyen4125
  Code xong (2026-12-20), `tsc` và lint sạch; bốn danh sách (`/admin/patients`, `/admin/staff`, `/medical-records?status=pending`, `/templates/all?is_active=true`) đã thử bằng admin: đều 200. Tab Tổng quan đã trở lại. Chưa thử màn trên máy (7.10).
- [x] **6.16 Bác sĩ: dùng các trường mới của `/doctor/patients/{id}`** (mã HIS trên D3, thẻ thông tin bệnh nhân, hồ sơ đang mở). 2 điểm · Người làm: dinhngoctuyen4125
  Code xong (2026-12-20), `tsc` và lint sạch; dữ liệu thật đã kiểm tra bằng curl (`his_code`, địa chỉ, BHYT, `current_record`). Bảng nghề nghiệp chuyển sang `src/shared/constants/occupations.ts`. Chưa thử màn D3 trên máy ở cả hai chế độ (7.10).
- [x] **6.15 Bệnh nhân: điểm hoạt động và PROMs của phiên khám, chỉ xem** (component cho P13). 1 điểm · Người làm: dinhngoctuyen4125
  Component xong (2026-12-20), `tsc` và lint sạch: `ExamScoresCard` (props `examId`, `recordType`) và `src/patient/api/exam-scores.ts`. Đã gắn vào P13 (7.3). Chưa thử với tài khoản bệnh nhân thật (7.10).

  BE-4 và BE-7 không còn ở đây: nhóm chỉ làm FE, đã chuyển thành yêu cầu gửi nhóm BE (mục "Làn B").

### Ly (lycalm): bệnh nhân, hồ sơ

- [x] **6.6 Hồ sơ của tôi: danh sách và chi tiết** (P11, P12). 3 điểm · Người làm: lycalm
- [x] **6.7 Phiên khám và đơn thuốc, chỉ xem** (P13, P14). 3 điểm · Người làm: lycalm
- [x] **6.8 Tệp đính kèm của hồ sơ cho bệnh nhân**. 2 điểm · Người làm: lycalm

  Xong 2026-12-20, nhánh `task/6.6-6.8-patient-records`:
  - Code mới: `src/patient/api/my-records.ts`; các màn `src/patient/pages/my-records/` (`[id]` là P12, `exam` là P13, `prescriptions` là P14); component trong `src/patient/components/records/`. Trong `home.ts` chỉ thêm nhánh của `getMyRecords`.
  - URL: `/my-records/<id>`, `/my-records/<id>/exams/<examId>`, `/my-records/<id>/prescriptions` (`Routes.patient.myRecord`, `myExam`, `myPrescriptions`).
  - Đã thử với BE local (Docker), tài khoản `0912345678`, bằng curl. Các API trả 1000 và đúng dạng map đang đọc: lịch sử phiên khám, hồ sơ, phiên khám, sinh hiệu, tổn thương, xét nghiệm, test kích thích, đơn thuốc kèm ngừng thuốc, tên thuốc, tệp, gửi và xoá ảnh. Bác sĩ kê một đơn mẫu cho hồ sơ HS-3 để P14 có dữ liệu.
  - `tsc`, lint và `expo export` (android, web) sạch. Đã chạy bản web với BE local trong Chrome cỡ điện thoại (script tự động, có chụp ảnh): đăng nhập bệnh nhân, tab Hồ sơ, P12, P13, P14 hiện đúng dữ liệu. Có URL mà BE tắt thì tab Hồ sơ báo lỗi kèm "Thử lại". Không có URL thì tab Hồ sơ vẫn là mock cũ. Chưa thử trên Android, iOS, và chưa thử chụp hay chọn ảnh bằng giao diện (gửi và xoá ảnh mới chỉ thử bằng curl).
  - Cho Tuyển (6.15): P13 (`src/patient/pages/my-records/exam.tsx`) để sẵn chỗ có comment, sau thẻ "Kết luận và dặn dò". Thay comment bằng dòng `<ExamScoresCard ... />`.
  - BE-24 (mới): API tệp không trả người tải lên, và bệnh nhân xoá được cả ảnh của bác sĩ. FE tạm chỉ cho xoá ảnh có mục đích "Ảnh bệnh nhân gửi".

### Hằng (thuyhang511-lt): bệnh nhân, tài khoản và dọn màn

- [x] **6.1 Hộp thư bệnh nhân và số chưa đọc** (BN-65). 2 điểm · Người làm: thuyhang511-lt
  - Có URL thì `/inbox` đọc `GET /notifications` qua `listNotifications` của bác sĩ (map lại sang dòng của bệnh nhân trong `home.ts`): chạm dòng gọi `setRead`, nút thùng rác xoá (`DELETE /notifications/{id}`), "Đánh dấu đã đọc" gọi `setRead` từng thông báo chưa đọc. Loại `appointment` vào chip "Nhắc nhập", `lab_result` vào "Từ bác sĩ".
  - Tab "Thông báo" có lại trên thanh tab bệnh nhân, kèm số chưa đọc (`usePatientUnread`): đọc lại mỗi lần đổi tab (BE không có push) và sau mỗi lần đọc, xoá trong app. Dữ liệu thử: `npm run backend:seed:notifications` nay seed thêm 4 thông báo cho `0912345678`.
- [x] **6.2 Đổi mật khẩu, ảnh đại diện, quên mật khẩu**. 2 điểm · Người làm: thuyhang511-lt
  - Đổi mật khẩu: dòng "Đổi mật khẩu" ở BN-66 mở `/my-profile/password` (`Routes.patient.myPassword`, không dùng `/account/password` vì bác sĩ đã có URL này), bọc `ChangePasswordScreen`; hàm `changePatientPassword` trong `src/patient/api/account.ts`. Mock: mật khẩu hiện tại `Benhnhan@2026`.
  - Ảnh đại diện: có URL thì bấm ảnh ở BN-66 để chọn, chụp hoặc xoá ảnh (dùng lại `uploadAvatar`, `removeAvatar` của bác sĩ); ảnh lấy từ `avatar_url`, qua `reachableMedia`. Mock vẫn là hình minh hoạ.
  - Quên mật khẩu: dùng màn chung `/forgot-password`, không sửa code.
- [x] **6.3 Sửa vị trí tổn thương**. 1 điểm · Người làm: thuyhang511-lt
- [x] **6.4 Màn bệnh nhân chưa có API** (ẩn hoặc báo khi có URL). 2 điểm · Người làm: thuyhang511-lt
  - Hàm `mockOnlyScreen`/`PatientNotOnServer` trong `src/patient/logic/mock-only.tsx` (header bệnh nhân + `NotOnServer`).
  - Ẩn hẳn khi có URL: thẻ "Bệnh án mạn tính" và "Trả lời B.9 trước tái khám" trên `/today` (không gọi `getTodayOverview`; còn thẻ "Tổn thương da"); dòng "câu trả lời chưa đồng bộ" của tờ đăng xuất (không gọi `getPendingCount`). Tạo tài khoản ở `/intake/account` xong thì về `/today`, không đi tiếp các bước lâm sàng.
  - Hiện `NotOnServer` khi có URL (chủ yếu cho link thẳng): `/appointment`, `/notification-settings`, `/otp`, các bước lâm sàng của `/intake/*` (lesion-type, photos, duration, compare, triggers, history, risk), cả nhóm `/record/*` (ở `record/_layout.tsx`).
  - Không đổi: `/phone-login` (là màn đăng nhập mật khẩu thật), `/intake/identity`, `/intake/admin`, `/intake/account` (tự đăng ký 1.6), `/diary/aas7` (7.7). Tab Hồ sơ đã theo API từ 6.6.
- [x] **6.5 Thử lại luồng bệnh nhân trên master mới**. 1 điểm · Người làm: thuyhang511-lt
  - Thử trên máy ảo Android Medium_Phone, BE deploy và mock: đăng ký, đăng nhập, đăng xuất, `/today`, nhật ký UAS7 tuần, lịch sử và chu kỳ, sàng lọc phản vệ, đợt tổn thương, vị trí, ảnh. Sửa: nhật ký UAS7 đọc điểm không lọc ngày (BE deploy trả 500/1012, BE-11); 409 của kiểm tra điều kiện UAS7 coi là chưa có hồ sơ MAN; chỉ mời điền bù từ ngày đầu chu kỳ (BE-12).

### Prompt cho task đợt 2

Task bệnh nhân (thay số mục):
```
Làm mục 6.1 trong docs/tasks/6-dot-2-benh-nhan-admin.md (đọc phần "Quy ước chung của đợt 2" và mục 6.1). Đọc docs/tasks/RULES.md trước.
Chỉ đọc những file mục đó nêu; xem API bằng `npm run -s api:show -- <mã hoặc tên hàm>`. Dùng lại map trong src/doctor/api, không chép.
Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
```

Task admin (thay số mục):
```
Làm mục 6.11 trong docs/tasks/6-dot-2-benh-nhan-admin.md (đọc phần "Quy ước chung của đợt 2" và mục 6.11). Đọc docs/tasks/RULES.md và docs/tasks/2.0-quy-uoc-admin.md trước.
Code gọi BE đặt trong src/admin/api/backend/; file mock chỉ thêm dòng rẽ nhánh.
Xong thì chạy tsc và lint, đánh dấu task trong docs/tasks/CHECKLIST.md, báo cáo theo mục 6 của RULES.
```

Task bác sĩ 6.16: dùng prompt của task bệnh nhân, thay số mục và bỏ câu "Dùng lại map trong src/doctor/api".

Task 3 điểm (6.6, 6.7, 6.9, 6.11): bật plan mode trước, duyệt kế hoạch rồi mới cho code.

---

## Thứ tự merge (để đỡ conflict)

- `src/admin/api/users.ts`: chỉ làn A đụng vào. Code mới của làn A nằm trong `src/admin/api/backend/`.
- `src/patient/api/home.ts`: làn D (1.1, hàm `getMyProfile`) và làn P (1.5) cùng sửa. **1.1 merge trước**, sau đó làn P rebase.
- `src/shared/auth/session.ts`: chỉ 1.1 sửa (thêm `username`).
- Màn chi tiết hồ sơ (3.4a, làn D) và các tab phiên khám (làn K): 3.4a merge trước, để sẵn tab "Phiên khám" và "Tệp". Làn K chỉ thêm nội dung vào hai tab đó.
- `src/doctor/api/medical-records.ts` là của làn D; `exams.ts`, `catalogs.ts` là của làn K. Cần hàm của làn kia thì import, không chép lại.
- `src/routes.ts`: làn A, D, K và P đều thêm route. Conflict ở đây chỉ là vài dòng thêm vào: khi rebase thì giữ cả hai bên.
- `generated/` và `services/`: chỉ làn B.

## Review PR (người điều phối)

- [ ] Không có `request('/...')` hay `fetch` viết tay. Mọi lời gọi đi qua `src/shared/api/services/`.
- [ ] Không sửa tay `src/shared/api/generated/` hay `services/`: chỉ sinh lại bằng `npm run api:types`.
- [ ] Khớp API Design: tên trường, giá trị, mã lỗi (so bằng `ResponseCode`, không viết số).
- [ ] Nhánh mock còn nguyên. Tự chạy thử không có `EXPO_PUBLIC_API_URL` ở một màn của PR.
- [ ] Không có snake_case lọt ra màn hình. Map nằm trong file api.
- [ ] Lỗi BE hiện câu tiếng Việt, không có màn trắng hay quay mãi.
- [ ] Không có package mới, `.env`, file xlsx hay `.planning/` trong PR.
- [ ] `npx tsc --noEmit` và `npx expo lint` sạch.
- [ ] Task đã được đánh `[x]` trong file này.
