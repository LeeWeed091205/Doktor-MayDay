# Giai đoạn 5: Admin, màn mới cho API đã có (A2, A5, A6, A8–A11)

BE đã có đủ API cho các màn này, nhưng FE chưa có màn nào. Mỗi mục là một task. Đọc kèm `RULES.md` và `2.0-quy-uoc-admin.md`.

## Quy ước chung

- Module: `src/admin/api/backend/<chủ-đề>.ts`. Màn: `src/admin/pages/app/<chủ-đề>/...`. Route: `src/app/admin/(app)/<chủ-đề>/...`, chỉ re-export. Đường dẫn khai báo trong `src/routes.ts`.
- **Lối vào:** thêm một nhóm "Hệ thống" trên màn `src/admin/pages/app/config.tsx`. Mỗi màn mới là một dòng `AdminMenuRow`, viết giống các dòng đang có ở đó.
- Màn mới **chỉ chạy khi có URL**. Không có URL thì ẩn dòng menu, không cần mock.
- Hình dạng màn: danh sách (`search-field` + dòng) → chạm một dòng thì mở chi tiết hoặc form sửa → nút thêm ở header. Xoá thì hỏi xác nhận bằng `AdminReasonSheet` (`reason-sheet.tsx`), giống các thao tác nhạy cảm khác. Đừng dùng `breaking-confirm-sheet`: sheet đó chỉ dành cho việc phát hành template.
- Xoá mà dữ liệu đang được dùng thì BE trả 9996 với `errorKey` riêng (xem từng mục). Hiện `message`, đừng tự viết câu khác.
- BE-2: danh sách không có `keyword` thì trả 1005. Khi thử, gõ từ khoá. Khi BE sửa xong thì chạy đúng mà không phải đổi code.

---

## 5.1 Chi nhánh và phòng khám (A8, A9)

**Nên làm sớm:** phiên khám (3.5) cần phòng khám, mà DB seed chưa có.

- A8: `topologyService.getListBranches({ query: { keyword, is_active, page_size: 100 } })`, `getBranch`, `createBranch({ body: { branch_name, address, phone_number?, is_active? } })`, `updateBranch`, `deleteBranch`.
  - Xoá chi nhánh còn dữ liệu thì nhận `BRANCH_HAS_DEPENDENCIES`.
- A9: chạm một chi nhánh để mở danh sách phòng khám của nó.
  - `listClinics({ params: { branch_id } })`, `getClinic`, `createClinic({ params: { branch_id }, body: { clinic_name } })`, `updateClinic`, `deleteClinic`.
  - Lỗi: `CLINIC_NAME_ALREADY_EXISTS` (trùng tên), `CLINIC_HAS_EXAM_SESSIONS` (đang có phiên khám).
- Kiểm tra: tạo phòng khám "Phòng khám Da liễu 1" trong chi nhánh 1, sửa tên, xoá được. Tạo lại một phòng khám để các bạn làm giai đoạn 3 dùng.

## 5.2 Người, nhân viên, bệnh nhân (A2, A5, thêm và sửa A4)

**Phụ thuộc:** 2.2, 2.3 (đã có map và `backend/accounts.ts`, `backend/patients.ts`).

- A2 Người: `adminService.listPersons`, `getPerson`, `createPerson`, `updatePerson`. Tìm theo tên hoặc SĐT. Form gồm họ tên, SĐT, CCCD, ngày sinh (`YYYY-MM-DD`), giới tính (`Nam` / `Nu`), địa chỉ.
- A5 Nhân viên: `listStaff({ query: { branch_id, keyword } })`, `getStaff`, `createStaff({ body: { person_id, branch_id } })`, `updateStaff` (đổi chi nhánh). Lọc theo chi nhánh bằng `select-field`.
- A4 thêm và sửa bệnh nhân: `createPatient`, `updatePatient`. Màn danh sách đã có từ 2.3; ở đây chỉ thêm form.
- Bẫy:
  - `PERSON_ALREADY_HAS_USER_ACCOUNT`: Người này đã có tài khoản;
  - `PATIENT_HIS_CODE_ALREADY_EXISTS`: trùng mã HIS;
  - SĐT trùng: `USER_PHONE_ALREADY_EXISTS`.

## 5.3 Thêm, sửa, xoá vai trò (A6) và quyền hạn (A10)

**Phụ thuộc:** 2.1.

- A6: thêm vào `/admin/roles` (màn của 2.1) nút thêm, sửa, xoá.
  - `rbacService.createRole({ body: { role_name, display_name, role_description? } })`, `updateRole`, `deleteRole`.
  - `role_name` là mã không dấu (ví dụ `ky_thuat_vien`); `display_name` là tên hiển thị.
  - Lỗi: `ROLE_IN_USE` (đang có người dùng), `ROLE_ALREADY_EXISTS`.
  - Bốn vai trò gốc (`admin`, `bac_si`, `dieu_duong`, `benh_nhan`): **ẩn nút xoá**, vì app dựa vào tên của chúng để phân quyền đăng nhập.
- A10 Quyền hạn: danh sách quyền định nghĩa sẵn trong code. **Chỉ sửa nhóm và mô tả**, không thêm hay xoá.
  - `listPermissions`, `getPermissionDetail`, `updatePermission`.
  - Xem body bằng `npm run -s api:show -- RBAC_UPDATE_PERMISSION`.

## 5.4 Danh mục y khoa (A11)

**Nên làm sớm:** đơn thuốc (3.7) cần danh mục thuốc, mà DB seed chưa có thuốc.

- Một màn gồm 3 tab (`segmented-tabs`): Thuốc · Loại nghiệm pháp · Đặc điểm sẩn phù. Mỗi tab là một danh sách, kèm form thêm và sửa.

  | Tab | API | Field |
  |---|---|---|
  | Thuốc | `catalogsService.getMedicines`, `getMedicine`, `createMedicine`, `updateMedicine`, `deleteMedicine` | `medicine_id` (**mã thuốc do người nhập**, chuỗi), `medicine_name`, `active_ingredient`, `treatment_group` |
  | Loại nghiệm pháp | `getTestTypes`, `getTestType`, `createTestType`, `updateTestType`, `deleteTestType` | `test_type_name`, `procedure_method`, `standard_duration` (số) |
  | Đặc điểm sẩn phù | `getWhealCharacteristics`, `createWhealCharacteristic`, `updateWhealCharacteristic`, `deleteWhealCharacteristic` | `characteristic_name`, `description` |

- Ba API danh sách này **trả mảng trần**, không phân trang và không có `keyword`. Tìm kiếm thì lọc tại máy.
- Lỗi trùng: `TEST_TYPE_ALREADY_EXISTS` và lỗi tương tự cho thuốc, đặc điểm. Xem `errorKey` khi thử.
- Màn `catalogs/[key]` cũ (danh mục "tình trạng bệnh" của template) **giữ nguyên mock**: BE không có danh mục đó.
- Kiểm tra: thêm thuốc mã `CET10`, tên "Cetirizine 10mg". Thêm lại cùng mã thì báo trùng. Xoá được.
