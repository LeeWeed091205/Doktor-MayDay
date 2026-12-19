# Đợt 2: hoàn thiện Bệnh nhân và Admin (từ 2026-12-19)

Bác sĩ đã nối xong API (trừ các chỗ BE đang lỗi, xem `BE-requests.md`). Đợt này làm nốt **bệnh nhân** và **admin**. **Điều dưỡng tạm dừng.**

Mỗi mục là một task. Ai làm và tiến độ ghi ở `CHECKLIST.md`, mục "Đợt 2". Đọc kèm `RULES.md`; task admin đọc thêm `2.0-quy-uoc-admin.md`.

**Cập nhật tối 2026-12-19, sau khi master nhận backend mới (`bf91180`):**
- **Nhóm chỉ làm FE.** BE-4 và BE-7 không còn là task của Tuyển: chúng là yêu cầu gửi nhóm BE (`BE-requests.md`). Tuyển nhận 6.15 và 6.16 thay vào.
- Backend mới có `GET/PUT /proms` và `GET/PUT /activity-assessments`. Mỗi API nhận `exam_id` và chỉ dùng cho phiên khám MAN. Bác sĩ đã nối D6d. Bệnh nhân được đọc của chính mình (6.15), không được ghi.
- `GET /doctor/patients/{id}` trả thêm nhiều trường (6.16). Danh sách không có `keyword` đã chạy (BE-2). Bản web gọi thẳng BE được vì đã có CORS (BE-1), không cần proxy.
- AAS7 vẫn chưa có API. `/activity-assessments` là điểm UAS7 do **bác sĩ** nhập cho một phiên khám, không thay được nhật ký AAS7 của bệnh nhân.

## Quy ước chung của đợt 2

- Nhánh mock giữ nguyên như mọi task trước: không có URL thì app chạy như cũ.
- **Màn chưa có API ở bản có URL:** không để dữ liệu giả lẫn với dữ liệu thật. Ẩn lối vào, hoặc hiện trạng thái chung "Chức năng này chưa có trên máy chủ" (6.4 cho bệnh nhân, 6.14 cho admin).
- **Dùng lại map của bác sĩ.** Phần lớn API bệnh nhân cần đọc (phiên khám, sinh hiệu, đơn thuốc, tệp, thông báo) đã có hàm map trong `src/doctor/api/`. Import và dùng lại, đừng chép. Hàm nào cần dùng chung thật thì chuyển nó sang `src/shared/`, trong cùng PR.
- Giao diện mới theo kiểu phẳng cam–tím Huy vừa làm. Component dùng chung ở `src/shared/components/flat-records/` (thẻ, tag, nút `HardButton`, chip lọc) và `src/shared/components/ui/dialog.tsx` (`showAlert` thay `Alert.alert`).
- Dữ liệu thử: `npm run backend:seed`, `backend:seed:clinical`, `backend:seed:forms`, `backend:seed:notifications` (xem `package.json`).
- Mã API nào `api:show` báo "no API ID" thì gọi bằng tên hàm, không cần thêm mã.

---

## Bệnh nhân

### 6.1 Hộp thư bệnh nhân (BN-65, `/inbox`) và số chưa đọc

**Phụ thuộc:** không. **Độ khó:** TB.

- `src/patient/api/home.ts`: `listPatientNotifications`, `markAllRead`, `subscribeNotifications` đang là mock. Có URL thì đọc `GET /notifications` (`notificationService.getNotifications`).
  - Chạm một thông báo: `PUT /notifications/{id}/read` (`setRead`).
  - Xoá: `DELETE /notifications/{id}`.
  - "Đánh dấu đã đọc tất cả": BE không có, nên gọi `setRead` cho từng thông báo chưa đọc (giống bác sĩ).
- Dùng lại map của bác sĩ trong `src/doctor/api/notifications.ts` (loại `appointment | lab_result | general`, ngày giờ). Nếu đem sang `src/shared/` thì sửa import của bác sĩ trong cùng PR.
- Số chưa đọc trên tab (`src/patient/logic/use-unread.ts`) đếm từ cùng danh sách.
  - `subscribeNotifications` có URL thì không có push: đọc lại khi màn được focus.
- Dữ liệu thử: `scripts/dev-seed-notifications.sql` mới seed cho bác sĩ và điều dưỡng. Thêm vài dòng cho bệnh nhân `0912345678`.
- `POST /notifications/token` (FCM) **không làm**: app chưa có `expo-notifications`.

### 6.2 Tài khoản bệnh nhân: đổi mật khẩu, ảnh đại diện, quên mật khẩu

**Phụ thuộc:** 6.12 (trang đổi mật khẩu dùng chung). **Độ khó:** TB.

- Đổi mật khẩu: thêm dòng "Đổi mật khẩu" vào `src/patient/pages/home/me.tsx`, mở trang mới `src/patient/pages/account/password.tsx`. Trang này chỉ bọc màn dùng chung (6.12 đã làm):
  - `<ChangePasswordScreen submit={...} signedOutHref="/password-changed" />` từ `src/shared/pages/account/change-password.tsx`;
  - `submit(current, next)` gọi `authService.changePassword` (`AUTH_CHANGE_PASSWORD`), rồi `clearSession()` và trả `true` (BE thu hồi mọi token). Mock: sai mật khẩu hiện tại thì ném `ApiError(..., 401)`, đúng thì trả `false` (quay lại). Mẫu: `changePassword` trong `src/doctor/api/profile.ts`, `changeAdminPassword` trong `src/admin/api/profile.ts`;
  - route mới `src/app/(patient)/account/password.tsx`, chỉ re-export.
- Ảnh đại diện: `PUT /profile/avatar` (multipart, field `file`), `DELETE /profile/avatar`. Ảnh hiện từ `avatar_url` của `GET /profile/person`. Chưa có ảnh thì giữ hình minh hoạ `PatientUserIllustration`.
  - Xem cách bác sĩ làm: `src/doctor/api/profile.ts`, `src/doctor/pages/tabs/profile.tsx`.
  - Link ảnh MinIO là `localhost:9000`: dùng `reachableMedia` (`src/shared/api/media-url.ts`) như bác sĩ.
- Quên mật khẩu: màn đăng nhập chung đã có "Quên mật khẩu" (`/forgot-password`). Thử với tài khoản bệnh nhân. Lỗi thì sửa, không lỗi thì ghi "đã thử" trong báo cáo.

### 6.3 Sửa vị trí tổn thương

**Phụ thuộc:** không (4.1 đã xong). **Độ khó:** dễ.

- `LESION_EDIT_LESION_LOCATION` (`lesionsService.editLesionLocation`) chưa được gọi ở đâu. Màn `/lesions/location/[locationId]` thêm "Sửa vị trí": đổi vùng trên hình cơ thể, ghi chú.
- `body_location` lưu dạng "<vùng> (trước|sau)" như 4.1.

### 6.4 Màn bệnh nhân chưa có API (khi có URL)

**Phụ thuộc:** 6.14 (component trạng thái chung). **Độ khó:** TB.

Các chỗ dưới đây **không có API**. Có URL thì ẩn lối vào hoặc hiện trạng thái "chưa có trên máy chủ"; mock giữ nguyên.

| Chỗ | Hàm mock | Lý do |
|---|---|---|
| `/appointment` | `getAppointment` | BE không có lịch hẹn |
| Thẻ tiến độ khai báo trên `/today` | `getTodayOverview` | BE không có |
| `/notification-settings` | `getNotificationSettings`, `saveNotificationSettings` | BE không có |
| `/diary/aas7` | `getAasToday`, `saveAasDay` | BE-5 (chưa có controller AAS7; `/activity-assessments` là điểm bác sĩ nhập, không dùng ở đây) |
| `/phone-login`, `/otp` | `requestOtp`, `verifyOtp` | BE đăng nhập bằng mật khẩu, không có OTP |
| `/record/*`, phần lâm sàng của `/intake/*`, `/record/photos` | `src/patient/api/record.ts`, `uploadPhoto`, `lookupHis` | BE-8 (bệnh nhân không được ghi khai báo) |
| Dòng "dữ liệu chưa đồng bộ" của tờ đăng xuất | `getPendingCount`, `syncPending` | dữ liệu giả; bác sĩ đã bỏ dòng này |

- Trạng thái chung dùng `NotOnServer` (`src/shared/components/ui/not-on-server.tsx`, 6.14 đã làm). Đừng viết cái mới.
  - Admin bọc cả màn bằng `mockOnlyScreen(Screen, 'Tiêu đề')` (`src/admin/logic/mock-only.tsx`): có URL thì hiện header kèm nút quay lại và `NotOnServer`, không có URL thì hiện màn cũ. Bệnh nhân làm một hàm giống vậy trong `src/patient/logic/`, dùng header của bệnh nhân.
- Ghi vào báo cáo: chỗ nào ẩn hẳn, chỗ nào hiện trạng thái.

### 6.5 Thử lại luồng bệnh nhân trên master mới

**Phụ thuộc:** không. **Độ khó:** dễ.

Master vừa nhận đợt giao diện phẳng của Huy (nút ảnh, chip lọc dùng chung). Chạy lại trên máy, cả có URL và mock:

- đăng ký (1.6), đăng nhập, đăng xuất;
- `/today` (4.4), nhật ký UAS7 tuần, lịch sử và chu kỳ (1.5, 4.3);
- sàng lọc phản vệ và gọi cấp cứu (1.4);
- đợt tổn thương, vị trí, ảnh (4.1).

Lỗi nhỏ sửa luôn. Lỗi do BE thì ghi `BE-requests.md`. Ghi ngắn trong CHECKLIST: đã thử màn nào, trên máy gì.

### 6.6 Hồ sơ của tôi: danh sách và chi tiết (P11, P12)

**Phụ thuộc:** không. BE-4 là yêu cầu gửi nhóm BE, chưa có ngày; làm theo cách dưới đây trước. **Độ khó:** khó.

- Tab `/records` (`src/patient/pages/home/records.tsx`) đang gọi `getMyRecords` (mock). Có URL thì:
  - đọc `MEDICAL_RECORDS_GET_PATIENT_RECORD_HISTORY` (`patient_id` = `getCurrentSession()?.personId`);
  - API này trả **từng phiên khám** (kèm `record_id`, tên bác sĩ, phòng khám), không trả hồ sơ. Gom theo `record_id` thành danh sách hồ sơ;
  - **ẩn** nút "Bắt đầu khai báo" (BE-8).
- Hồ sơ chưa có phiên khám nào thì không hiện (BE-4). Danh sách rỗng ghi: "Hồ sơ sẽ hiện sau lần khám đầu tiên." Khi nhóm BE làm xong BE-4, đổi sang API mới.
- P12 chi tiết hồ sơ (màn mới, `src/patient/pages/my-records/[id].tsx`): `MEDICAL_RECORDS_GET_MEDICAL_RECORD` (bệnh nhân được gọi). Hiện loại, trạng thái, chẩn đoán, tiền sử; danh sách phiên khám của hồ sơ (`getListExams({ query: { record_id } })`); chạm một phiên thì mở 6.7.
- Dùng thẻ và tag phẳng ở `src/shared/components/flat-records/` (`RecordListCard`, `StickerTag`, `recordTone`), giống danh sách của bác sĩ và điều dưỡng.

### 6.7 Phiên khám và đơn thuốc, chỉ xem (P13, P14)

**Phụ thuộc:** 6.6. **Độ khó:** khó.

- P13 chi tiết phiên khám (màn mới): `MEDICAL_RECORDS_GET_EXAM_DETAILS`, `MEDICAL_RECORDS_GET_LIST_VITAL_SIGNS`, `getListLesionDetails`, `LAB_GET_LAB_RESULTS`, `STIM_TEST_SESSION_GET`. Bệnh nhân được gọi cả 5 API.
- P14 đơn thuốc: `PRESCRIPTIONS_GET_PRESCRIPTIONS` (`record_id`), `PRESCRIPTIONS_GET_STOP_MEDICATION`; tên thuốc từ `catalogsService.getMedicine`.
- Dùng lại map của làn K: `src/doctor/api/exams.ts`, `src/doctor/api/exam-orders.ts`. Không có nút sửa; bệnh nhân chỉ xem.
- Điểm hoạt động (UAS7) và PROMs của phiên khám: Tuyển làm component ở 6.15. P13 chỉ thêm một dòng `<ExamScoresCard examId={...} recordType={...} />`. Phiên khám CAP thì component không hiện gì.

### 6.8 Tệp đính kèm của hồ sơ cho bệnh nhân

**Phụ thuộc:** 6.6. **Độ khó:** TB.

- Trong P12, thêm phần "Ảnh và tệp": `MEDIA_GET_ATTACHMENTS` (`record_id`), thêm ảnh bằng `MEDIA_CREATE_ATTACHMENT`, xoá ảnh của chính mình bằng `deleteAttachment`. BE cho bệnh nhân gọi cả 3 API.
- Dùng lại map và khung xem ảnh của bác sĩ: `src/doctor/api/record-files.ts`, `src/doctor/components/medical-record/file-viewer.tsx`, `photo-item.tsx`. Link ảnh đi qua `reachableMedia`.
- Link MinIO sống khoảng 15 phút: đọc lại danh sách khi mở màn.
- Màn `/record/photos` (luồng khai báo) **không** đổi ở task này: thuộc 6.4 (BE-8).

---

## Admin

### 6.9 Template: danh sách, chi tiết, xem trước (AD-30, AD-31, AD-32)

**Phụ thuộc:** không. **Độ khó:** khó.

- `src/admin/api/templates.ts` là mock theo mô hình nhiều phiên bản (draft, staging, publish). BE đơn giản hơn: một template có `code_template`, `name`, `description`, `version` (chuỗi), `is_active`, rồi mục → câu hỏi → lựa chọn.
- Code gọi BE đặt trong `src/admin/api/backend/templates.ts`; `templates.ts` chỉ thêm dòng rẽ nhánh.
- AD-30: `listTemplates({ query: { is_active, page, limit } })` (`GET /templates/all`). Mỗi template là một dòng; `is_active` true là "Đang dùng", false là "Ngừng dùng".
  - BE không có loại mạn/cấp/bệnh nhân: đoán theo tiền tố mã (`MAN-`, `CAP-`).
- AD-31: `getTemplateTree` (`GET /templates/{id}`). Cấu trúc = danh sách mục kèm số câu hỏi.
  - Lịch sử phiên bản: BE chỉ có một `version`, nên chỉ hiện một dòng.
- AD-32: dựng xem trước từ cây mục và câu hỏi (số thứ tự, mục, câu, lựa chọn).
- Dữ liệu thử: `npm run backend:seed:forms` tạo `MAN-KHAM-DAU-V1` và `CAP-KHAM-DAU-V1`.

**Đã làm (2026-12-19):**
- Mô hình của BE khác mock quá nhiều nên rẽ nhánh ở **màn**, không ở `templates.ts`: mỗi màn có `Live...Screen` (có URL) và `Mock...Screen` (màn cũ, giữ nguyên). Code gọi BE và map ở `src/admin/api/backend/templates.ts` (`listLiveTemplates`, `getLiveTemplate`, `previewQuestions`).
- Tab "Template" có lại trong thanh tab admin (`src/app/admin/(app)/(main)/_layout.tsx`).
- AD-30: chip Tất cả / Đang dùng / Ngừng dùng. AD-31: số câu hỏi (không tính `label`, `group_questions`), danh sách mục kèm số câu và ai điền. AD-32: tab Bệnh nhân / Bác sĩ lọc mục theo `filled_by`, câu bắt buộc có `*`, hiện lựa chọn, gợi ý và chú thích.
- Lịch sử phiên bản không hiện: BE chỉ có một chuỗi `version`.

### 6.10 Template: tạo, sửa, bật/tắt, xoá

**Phụ thuộc:** 6.9. **Độ khó:** TB.

- Tạo: `createTemplate({ body: { code_template, name, description?, version?, is_active? } })`.
- Sửa thông tin: `updateTemplate`. Bật hoặc tắt dùng = `is_active`; màn publish (AD-33, AD-34) dùng cho việc này.
- Xoá: `deleteTemplate`. Hỏi xác nhận bằng `AdminReasonSheet`. BE từ chối khi template đã có hồ sơ thì hiện `message`.
- Không có ở BE, ẩn khi có URL: so sánh phiên bản (AD-35), xung đột bản nháp (AD-37), danh mục của template (AD-36, `getCatalog`).

**Đã làm (2026-12-19):**
- Tạo: nút "+" ở danh sách, tờ nhập mã, tên, mô tả, phiên bản, trạng thái; lưu xong mở chi tiết. Mã chỉ gồm chữ, số, `-`, `_`. Mã trùng báo ngay dưới ô mã.
- Sửa và xoá: nút bút ở chi tiết. Mã không sửa được. Xoá hỏi lý do (`AdminReasonSheet`); template đã có hồ sơ thì báo "Đã có hồ sơ bệnh án tạo từ template này nên không xoá được..." (BE trả 409 chung chung, xem BE-23).
- Bật/tắt: nút "Ngừng dùng template" / "Dùng lại template" ở chi tiết, hỏi xác nhận bằng `showAlert`. **Không** dùng màn publish (AD-33, AD-34): màn đó là quy trình nhiều bước của mock.
- Có URL thì các màn so sánh, nháp, publish, danh mục hiện `NotOnServer` (bọc `mockOnlyScreen`, xem 6.14).

### 6.11 Template: soạn mục và câu hỏi

**Phụ thuộc:** 6.9. **Độ khó:** khó.

- Mục: `createSection({ params: { template_id }, body: { title, order, is_required?, filled_by? } })`, `updateSection`, `deleteSection`.
- Câu hỏi: `createQuestion({ params: { section_id }, body: { question_id, question_text, type_question, order, options?, ... } })`, `updateQuestion`, `deleteQuestion`.
  - Kiểu câu hỏi bác sĩ đang hiển thị được: `text`, `date`, `number`, `radio`, `checkbox`, `mix_text_image`, `image_upload`, `label` (`src/doctor/api/record-forms.ts`). Chỉ cho chọn các kiểu này.
  - `show_if_answer`, `condition_rules` (JSON) chưa làm: bác sĩ cũng chưa xử lý.
- Code đặt trong file riêng `src/admin/api/backend/template-editor.ts`, để không đụng file của 6.9 và 6.10.
- Chỗ gắn vào giao diện (6.9 đã làm): thẻ "Cấu trúc" trong `LiveTemplateDetailScreen` (`src/admin/pages/app/templates/[id]/index.tsx`). Kiểu `LiveSection`, `LiveQuestion` và `getLiveTemplate` ở `src/admin/api/backend/templates.ts`; mở rộng kiểu ở đó nếu cần thêm trường. Màn chi tiết đọc lại khi được focus, nên sửa ở màn con xong quay về là thấy.
- Kiểm tra: tạo mục và câu hỏi ở admin, rồi mở tab "Biểu mẫu" của một hồ sơ bên bác sĩ thấy đúng. Nút "Xem như bệnh nhân / bác sĩ" ở chi tiết cũng cho xem nhanh.

### 6.12 Tài khoản: đổi mật khẩu dùng chung, xoá tài khoản, chi tiết quyền

**Phụ thuộc:** không. **Độ khó:** TB.

- Chuyển trang đổi mật khẩu của bác sĩ (`src/doctor/pages/account/password.tsx`) thành trang dùng chung `src/shared/pages/account/password.tsx`. Bác sĩ re-export lại. Admin thêm dòng "Đổi mật khẩu" ở tab Cá nhân. 6.2 dùng cho bệnh nhân.
- Vô hiệu tài khoản: `ADMIN_DELETE_USER` (`adminService.deactivateUser`) ở màn chi tiết tài khoản. Khác với khoá: xem BE làm gì trước khi đặt tên nút.
- Quyền: `RBAC_GET_PERMISSION_DETAIL` ở màn danh sách quyền; `RBAC_REMOVE_ROLE_PERMISSION` để gỡ một quyền khỏi vai trò, nếu màn chi tiết vai trò cần (lưu cả danh sách đã có `setRolePermissions`).

**Đã làm (2026-12-19):**
- Màn dùng chung: `ChangePasswordScreen({ submit, signedOutHref })` ở `src/shared/pages/account/change-password.tsx`. Ô mật khẩu, thẻ điều kiện và luật chuyển từ `src/doctor/components/profile/` sang `src/shared/components/account/`.
- Bác sĩ: `src/doctor/pages/account/password.tsx` chỉ còn bọc màn chung, chạy như cũ.
- Admin: dòng "Đổi mật khẩu" ở tab Cá nhân, mở `/admin/password` (`changeAdminPassword` trong `src/admin/api/profile.ts`). Đổi xong thì BE đăng xuất mọi phiên; màn "Đã đổi mật khẩu" nhận `?role=admin` để nút quay về đăng nhập admin.
- **Không thêm** nút vô hiệu tài khoản: `ADMIN_DELETE_USER` của BE chỉ đặt `is_active=false`, giống hệt nút "Khoá tài khoản" đã có.
- **Không thêm** chi tiết quyền: `RBAC_GET_PERMISSION_DETAIL` trả đúng các trường mà danh sách quyền đã hiện. `RBAC_REMOVE_ROLE_PERMISSION` cũng không cần, vì màn vai trò lưu cả danh sách bằng `setRolePermissions`.

### 6.13 Tổng quan admin (AD-10) bằng số liệu thật

**Phụ thuộc:** không. **Độ khó:** TB.

- Hiện tại không có tab Tổng quan. Commit `131a926` của Huy đã bỏ tab vì BE không có API tổng quan, và route `src/app/admin/(app)/(main)/overview.tsx` chuyển thẳng sang `/admin/users`. Task này đưa tab trở lại:
  - route `overview.tsx` re-export lại `src/admin/pages/app/main/overview.tsx`;
  - thêm `overview` vào `ADMIN_TABS` trong `src/app/admin/(app)/(main)/_layout.tsx`, đứng đầu. Tab Template (6.9) đã có trong file này, giữ nguyên.
- `getOverview` (`src/admin/api/overview.ts`) là mock. Có URL thì lấy số từ trường tổng của danh sách, gọi `page_size: 1`:
  - bệnh nhân: `total_items` của `ADMIN_LIST_PATIENTS`;
  - nhân viên: `total_items` của `ADMIN_LIST_STAFF`;
  - hồ sơ chờ xử lý: `totalElements` của `MEDICAL_RECORDS_LIST_MEDICAL_RECORDS` với `status=pending`;
  - template đang dùng: `total_elements` của `GET /templates/all?is_active=true`.
- Đổi nhãn cho đúng số liệu ("Bệnh nhân", "Nhân viên", "Hồ sơ chờ xử lý"...). BE không có bác sĩ đang online, cảnh báo phản vệ 24h, lỗi HIS, đăng nhập sai: ẩn các dòng đó khi có URL.
- `getDataQuality`, `getSafety24h`, `getCdssKpi`, `listAnomalies`: không có API, để 6.14 ẩn.

### 6.14 Màn admin chưa có API (khi có URL)

**Phụ thuộc:** không. **Độ khó:** dễ.

Có URL thì ẩn lối vào các màn dưới đây; mock giữ nguyên.

- Nhật ký (`/admin/logs/**`), xuất dữ liệu (`/admin/export/**`), HIS (`/admin/his/**`), luật cảnh báo (`/admin/rules/**`), endotype, tuân thủ (`/admin/compliance/**`).
- Giám sát: chất lượng, an toàn, CDSS, bất thường, nghiên cứu viên.
- Duyệt tài khoản chờ (`/admin/pending-accounts`), nhập CSV (`/admin/accounts/import`), đặt lại mật khẩu bác sĩ, bật lại 2FA.
- Thiết bị, bảo mật (`/admin/devices`, `/admin/security`).

- Mở thẳng bằng đường dẫn thì hiện trạng thái chung, không hiện dữ liệu giả. Component `NotOnServer` (`src/shared/components/ui/not-on-server.tsx`) làm ở task này; 6.4 của bệnh nhân dùng lại.

**Đã làm (2026-12-19):**
- 30 màn bọc `mockOnlyScreen` (`src/admin/logic/mock-only.tsx`): mọi màn trong danh sách trên, cùng so sánh, nháp, publish template và danh mục của template (6.10).
- Lối vào: sau `131a926`, các lối còn lại vào những màn này đều nằm trong nhánh mock (tổng quan mock, chip Quy tắc/Danh mục của màn template mock), nên không phải ẩn thêm. Đặt lại mật khẩu bác sĩ và bật lại 2FA không còn màn nào gọi.
- Màn mới không có API thì bọc như sau: đổi `export default function X` thành `function X`, rồi thêm `export default mockOnlyScreen(X, 'Tiêu đề')`.

---

## Bổ sung sau backend 2026-12-19

### 6.15 Bệnh nhân: điểm hoạt động và PROMs của phiên khám (chỉ xem)

**Phụ thuộc:** không để làm component; gắn vào P13 sau khi 6.7 có màn. **Độ khó:** dễ.

- API: `CHRONIC_GET_ACTIVITY_ASSESSMENT` (`activityService.getActivityAssessment({ query: { exam_id } })`) và `CHRONIC_GET_PROMS` (`promsService.getProms`).
  - Bệnh nhân chỉ đọc được phiên khám của chính mình. Ghi bị từ chối (403), nên không có nút sửa.
  - Chỉ có ở phiên khám của hồ sơ MAN. Phiên CAP trả 400 (`RECORD_TYPE_MISMATCH`). Bác sĩ chưa nhập điểm thì trả 404.
- Dùng lại code của bác sĩ trong `src/doctor/api/exam-orders.ts`, không chép:
  - `getActivity`, `getProms`: đã đổi 404 thành `null`;
  - nhãn và khoảng điểm: `ACTIVITY_GROUPS`, `PROMS_GROUPS`.
- Code:
  - API: `src/patient/api/exam-scores.ts`. Không có URL thì trả một bộ điểm mẫu cho phiên MAN.
  - Component: `src/patient/components/records/exam-scores-card.tsx`, props `examId`, `recordType`. Chỉ xem:
    - UAS7: tổng ở ba cột (không dùng thuốc, dùng thuốc đều, dùng thuốc không đều), HSS7, ISS7, có đủ 7 ngày hay không;
    - PROMs: UCT, AECT, DLQI, CU-Q2oL;
    - người đánh giá (`assessor_name`) và ngày;
    - ô trống thì ẩn dòng;
    - chưa có điểm: "Bác sĩ chưa nhập điểm cho lần khám này";
    - hồ sơ CAP: không render gì.
- Ly gắn component vào P13 (6.7) bằng một dòng. Không sửa file của Ly.
- Thử: bác sĩ nhập điểm ở D6d, rồi đăng nhập bệnh nhân `0912345678` và mở phiên khám đó. Nếu 6.7 chưa xong, gắn tạm vào một màn bệnh nhân để thử, nhưng không commit chỗ gắn tạm.

### 6.16 Bác sĩ: dùng các trường mới của `/doctor/patients/{id}`

**Phụ thuộc:** không. **Độ khó:** TB.

- BE trả thêm (xem bằng `npm run -s api:show -- DoctorPatientDetailResponse`):
  - `his_code`, `date_of_birth`, `avatar_url`;
  - địa chỉ (`street_address`, `ward_commune`, `province_city`), `occupation`, `ethnicity`;
  - `health_insurance_number`, `health_insurance_valid_until`;
  - `emergency_contact_name_and_address`, `emergency_contact_phone_number`;
  - `current_record`: hồ sơ đang mở (loại, trạng thái, chẩn đoán) kèm `latest_exam`, `latest_uas7`, `latest_uct`.
- Đã nối ở `bf91180`: `his_code` và `date_of_birth` trong `profileFromDto` (`src/doctor/api/patients.ts`).
- Còn làm:
  - Thẻ bệnh nhân trên D3 (`src/doctor/pages/medical-record/detail.tsx`, chỗ tạo `code: BN-…`) vẫn hiện mã tự sinh `BN-000002`. Có URL thì hiện `his_code`; không có thì giữ `BN-…`.
  - Thẻ "Thông tin bệnh nhân" ở đầu tab Tổng quan của D3 (`src/doctor/components/medical-record/tabs/overview-tab.tsx`):
    - ngày sinh, giới, SĐT, địa chỉ, nghề nghiệp, dân tộc;
    - số và hạn BHYT;
    - người liên hệ khẩn cấp;
    - ảnh, qua `reachableMedia`.
  - Thêm các trường đó vào kiểu `Patient` và `profileFromDto`. Mock thêm vài giá trị mẫu.
  - Phần "Hồ sơ đang mở" từ `current_record`: lần khám gần nhất (lần thứ mấy, ngày), UAS7 gần nhất (`latest_uas7.latest_score`), UCT và DLQI gần nhất. Trường null thì ẩn dòng.
  - Nghề nghiệp là mã không dấu (`"Khac"`). Bảng nhãn đã có: `OCCUPATIONS` trong `src/admin/api/backend/people.ts`. Cần dùng chung thì chuyển sang `src/shared/` trong cùng PR. Không để mã lọt ra màn.
- BS-23 (màn hồ sơ bệnh nhân riêng) đã bỏ ở `f794a44`: không dựng lại.
