# Giai đoạn 3: Bác sĩ, hồ sơ bệnh án và phiên khám (màn D1–D8)

Đây là phần lệch nhiều nhất giữa FE và BE, và cũng là phần **làm FE nhiều nhất**. Mỗi mục dưới đây là một task: người nhận chỉ đọc mục của mình, cùng `RULES.md`.

## Vì sao phải dựng lại

- **FE hiện tại** dựng theo design cũ: worklist, hồ sơ là một template gồm nhiều section, đi theo bước `/record/[id]/administrative → history → diagnosis → ...`, có chỉ định xét nghiệm, đồng bộ HIS, xung đột đồng bộ. Các module `src/doctor/api/{worklist,records,patients,attachments,sync,notifications}.ts` gọi endpoint **đoán** (`/worklist`, `/records`...). BE không có các endpoint này.
- **BE**:
  - hồ sơ CAP (mày đay cấp) hoặc MAN (mạn);
  - trong hồ sơ là các phần upsert riêng: chẩn đoán, tiền sử, dị ứng, nhiễm trùng...;
  - mỗi hồ sơ có nhiều phiên khám (`/exams`);
  - mỗi phiên khám có các tab: khám lâm sàng, sinh tồn, tổn thương, cận lâm sàng, test kích thích, đơn thuốc.
- `window_navigation_new.html` (màn D1–D8) là bản thiết kế **khớp với BE**. Làm theo nó. **Đừng mở file đó**: thông tin cần dùng đã chép vào từng mục bên dưới.

## Quy ước riêng cho giai đoạn 3

- **Không sửa** các module cũ (`worklist.ts`, `records.ts`, `sync.ts`). Viết module mới, tên theo khái niệm của BE:
  - `src/doctor/api/medical-records.ts`;
  - `src/doctor/api/exams.ts`;
  - `src/doctor/api/catalogs.ts` (thuốc, loại nghiệm pháp, đặc điểm sẩn phù, phòng khám).
  - Màn cũ giữ nguyên cho chế độ mock, cho đến khi team quyết định xoá.
- Màn mới đặt dưới `src/doctor/pages/medical-record/` và route `src/app/(doctor)/medical-record/...`. Route chỉ re-export.
- Module mới **không cần mock**. Màn mới chỉ dùng khi có URL; không có URL thì giữ luồng cũ. Rẽ nhánh ở chỗ điều hướng: `getApiBaseUrl() ? màn mới : màn cũ`.
- Giá trị cố định của BE:
  - `loai_benh_an`: `"CAP"` hoặc `"MAN"`;
  - `trang_thai`: `draft`, `pending`, `in_progress`, `completed`, `cancelled` (hai giá trị cuối không đổi được nữa);
  - tiền sử gia đình: `"Co"`, `"Khong"`, `"Khong ro"`.
- **Request** của nhóm hồ sơ dùng tên field tiếng Việt (`loai_benh_an`, `trang_thai`...). **Response** dùng tiếng Anh (`record_type`, `status`...). Cứ theo type.
- Tạo phiên khám cần `clinic_id`, mà DB seed **chưa có phòng khám**. Tạo một phòng khám qua API (`POST /branches/1/clinics`, token admin) hoặc làm task 5.1 trước.

---

## 3.0 Chốt mô hình (việc của trưởng nhóm, không code)

Quyết định:
1. Màn chính của bác sĩ là **danh sách hồ sơ (D1)** thay cho worklist?
2. Bỏ hẳn các luồng mà BE không có: template, chỉ định xét nghiệm, đồng bộ HIS, xung đột?
3. Có giữ màn cũ cho chế độ mock không, hay xoá?

**Đã chốt (2026-12-13):** đồng ý cả 3, theo window navigation.
1. Có `EXPO_PUBLIC_API_URL` thì tab chính của bác sĩ là D1 (`src/doctor/pages/medical-record/list.tsx`); không có URL thì vẫn là worklist mock.
2. Màn mới không có template, chỉ định xét nghiệm, đồng bộ HIS, xung đột.
3. Màn cũ giữ nguyên cho chế độ mock, chưa xoá.

Route đã có: `/medical-record/new` (D2, đang là màn chờ của task 3.3) và `/medical-record/[id]` (D3). Dùng `Routes.doctor.newMedicalRecord` và `Routes.doctor.medicalRecord(id)`.

## 3.1 D1 Trang chủ bác sĩ: danh sách hồ sơ

**Phụ thuộc:** 3.0. **BE:** đủ.

- API: `medicalRecordsService.listMedicalRecords({ query: { patient_id?, record_type?, status?, page, size } })`.
  - Trả `{content, number, size, totalElements, totalPages}`. Mỗi item có `record_id, patient_id, full_name, record_type, status`.
  - `page` gửi từ 1.
- Màn:
  - tìm theo bệnh nhân;
  - lọc CAP/MAN và trạng thái (dùng chip, giống bộ lọc worklist hiện có);
  - kéo xuống để tải lại; cuộn xuống cuối thì tải trang tiếp;
  - nút "Tạo hồ sơ" dẫn sang D2;
  - chạm một hồ sơ thì mở D3.
- Dùng lại: `src/shared/components/worklist/*` (dòng, chip), `record-tag.tsx` (nhãn CAP/MAN).
- Đặt ở tab `index` của `(doctor)/(tabs)` khi có URL.
- **Đã làm.** Module `src/doctor/api/medical-records.ts` có sẵn: type `RecordType`, `RecordStatus`, nhãn tiếng Việt, `recordCode(id)` ("HS-12"), `isRecordClosed()`. Các task 3.x dùng lại, không định nghĩa lại.
- BE không có tìm theo tên (chỉ có `patient_id`), nên ô tìm kiếm lọc trên các hồ sơ đã tải.
- Xin trang vượt quá trang cuối thì BE trả **9994** (không phải danh sách rỗng). Module đã đổi thành trang rỗng.

## 3.2 Tab Bệnh nhân: tìm và xem bệnh nhân

**BE-3 xong phần tìm và xem** (2026-12-15).

| Màn | API |
|---|---|
| BS-20 Tìm bệnh nhân | `doctorPatientService.searchPatients({ query: { q, page, page_size } })`. `q` khớp tên, SĐT và mã HIS; `q` rỗng trả lỗi, nên FE không gọi khi chưa gõ (SĐT cần từ 3 số) |
| BS-23 Hồ sơ bệnh nhân | `doctorPatientService.getPatientDetail({ params: { patient_id } })`, cộng danh sách hồ sơ, lịch sử phiên khám và điểm UAS7 như trước |

- Backend chỉ trả **năm sinh** (`year_of_birth`), nên FE dùng `birthYear` và tính tuổi theo năm. Giới tính là `"Nam"` hoặc `"Nu"`. Số điện thoại trả đầy đủ, FE che bằng `maskPhone`.
- Mã `BN-000123` là FE ghép từ `patient_id`, không phải mã HIS.
- Bệnh nhân chưa có hồ sơ vẫn mở được (trước đây báo 404).
- **Chưa có API:** tạo bệnh nhân và tra HIS cho bác sĩ (BS-22), xem BE-21. Bản có backend báo lỗi tiếng Việt, bản mock giữ nguyên.

## 3.3 D2 Tạo hồ sơ

**Phụ thuộc:** 3.1, BE-3 (chọn bệnh nhân).

- API: `medicalRecordsService.createMedicalRecord({ params: { patient_id }, body: { loai_benh_an, thoi_gian_khoi_phat_tuan, ... } })`.
- Luật trên design: hệ thống **tự phân loại** CAP/MAN theo thời gian khởi phát, ngưỡng 6 tuần: nhỏ hơn 6 tuần là CAP, từ 6 tuần là MAN. Hiện kết quả cho bác sĩ xác nhận.
- Bệnh nhân đã có hồ sơ đang mở thì BE trả 9996 `PATIENT_ALREADY_HAS_ACTIVE_RECORD`. Bắt lỗi này và đưa bác sĩ tới hồ sơ đang mở.
- Chọn bệnh nhân: có URL thì tìm bằng `searchPatients` (xem 3.2) rồi chọn một dòng; bản mock vẫn gõ `patient_id`. Mở từ hồ sơ bệnh nhân thì đã có sẵn `patientId` trong URL.

## 3.4 D3 Chi tiết hồ sơ và D4 Bệnh án lâm sàng (form CAP/MAN)

**Phụ thuộc:** 3.1.

- D3: `getMedicalRecord({ params: { id } })`, `updateMedicalRecord`, `deleteMedicalRecord`. Header là bệnh nhân. Các tab: Tổng quan · Bệnh án lâm sàng · Phiên khám · Diễn biến tại nhà · Tệp.
- D4: form hiện theo `record_type`, mỗi phần có nút lưu riêng (upsert).

  | Loại | Phần | Hàm service |
  |---|---|---|
  | CAP | chẩn đoán cấp | `upsertAcuteDiagnosis` |
  | CAP | tình trạng nhiễm trùng | `upsertInfectionStatus` |
  | MAN | chẩn đoán mạn | `upsertChronicDiagnosis` |
  | MAN | các đợt bệnh trước | `upsertPreviousEpisodes` |
  | cả hai | tiền sử bản thân | `upsertSelfHistory`. **Không dùng `upsertSelfHistory_1`**: đó là đường dẫn phụ trùng lặp |
  | cả hai | bối cảnh dị ứng | `upsertAllergyContext` |

- Xem field của từng phần bằng `npm run -s api:show -- upsertAcuteDiagnosis`.
- Dùng lại field component của các màn `src/doctor/pages/record/*` cũ: ô chọn, ô nhập, nhóm checkbox.
- Đây là việc lớn. Nên tách: 3.4a D3, 3.4b form CAP, 3.4c form MAN.

**3.4a đã làm.** Màn `src/doctor/pages/medical-record/detail.tsx`, route `/medical-record/[id]`:
- mỗi tab một file trong `src/doctor/components/medical-record/tabs/`:
  - `overview-tab.tsx`: thông tin chung (sửa được), đổi trạng thái, xoá;
  - `clinical-tab.tsx`: danh sách các phần của D4, đã nhập hay chưa;
  - `home-tab.tsx`: dẫn sang màn UAS7 và tổn thương của bệnh nhân (3.8);
  - `exams-tab.tsx` (3.5) và `files-tab.tsx` (3.9): đang để trống, là của làn K.
- D4 có route `/medical-record/[id]/clinical?section=<RecordSectionKey>` (`Routes.doctor.medicalRecordClinical`), đang là màn chờ của 3.4b và 3.4c.
- Module có `getMedicalRecord` (các phần D4 nằm trong `record.sections`, dạng object thô của BE), `sectionHasData`, `recordSections(type)`.
- Ngày: `src/doctor/components/medical-record/dates.ts` đổi "DD/MM/YYYY" qua lại với dạng của BE.
- BE không chặn sửa hồ sơ đã đóng; FE tự khoá. Chi tiết hồ sơ của BE thiếu tên bệnh nhân (BE-10): khi mở D3, truyền tên qua `Routes.doctor.medicalRecord(id, patientName)`.

**3.4b và 3.4c đã làm.** Màn D4 `src/doctor/pages/medical-record/clinical.tsx`: mỗi phần một thẻ, nút "Lưu phần này" riêng.
- Field của 6 phần khai báo dạng bảng trong `src/doctor/api/record-sections.ts` (tên field request và response được `tsc` kiểm theo type sinh ra). Một component `section-form.tsx` vẽ mọi phần. Sửa hay thêm field thì sửa bảng, không sửa form.
- Upsert **ghi đè cả phần**: field không gửi thành null. Form luôn gửi đủ; field bị ẩn theo điều kiện thì gửi null (ví dụ "ghi rõ" khi chưa chọn "Có").
- Thời gian của chẩn đoán cấp là ISO 8601 ("PT2H", "P3D"; BE trả "P3D" thành "PT72H"). Form cho nhập số + phút/giờ/ngày.
- **Cần chốt với design** (đang là giả định, ghi `ASSUMPTION` trong code):
  - đơn vị các số thời gian BE không ghi: nhiễm trùng tính theo ngày, tiếp xúc dị nguyên tính theo giờ, đợt gần nhất (MAN) tính theo tháng;
  - BE không kiểm giá trị của `tien_su_benh_nen_*` (chẩn đoán cấp): đang dùng `CO/KHONG/KHONG_RO` như tiền sử bản thân; `nhom_yeu_to_nghi_ngo` đang dùng 4 nhóm Thức ăn, Thuốc, Côn trùng, Khác;
  - điều kiện hiện field: thể cảm ứng chỉ hiện khi chẩn đoán có CIndU, phân nhóm CSU khi có CSU, chi tiết các đợt trước khi "Đã từng có đợt tương tự" = Có.

## 3.5 D5 Danh sách phiên khám và D6 Tổng quan phiên khám

**Phụ thuộc:** 3.4, có ít nhất một phòng khám.

- Viết vào `src/doctor/components/medical-record/tabs/exams-tab.tsx` (tab "Phiên khám" của D3, đã có sẵn). Màn D6 đặt dưới `src/doctor/pages/medical-record/`.
- D5: `examsService.getListExams({ query: { record_id } })`. Nút "Tạo phiên khám" gọi `createExam` với `{record_id, clinic_id, exam_date, ...}`. Chọn phòng khám qua `topologyService.listClinics({ params: { branch_id } })`; lấy `branch_id` từ `getEmployeeProfile`.
- D6: `getExamDetails({ params: { exam_id } })` và `updateExam`. Gồm sốt, nhiệt độ, lấy huyết thanh, ngày tái khám, kế hoạch, dặn dò. Bên dưới là thanh tab dẫn tới D6a–D6g.

## 3.6 D6a Khám lâm sàng, D6b Sinh tồn, D6c Chi tiết tổn thương

**Phụ thuộc:** 3.5.

- D6a: `upsertAcuteExamFindings` (CAP) hoặc `upsertChronicExamFindings` (MAN). Dropdown đặc điểm sẩn phù lấy từ `catalogsService.getWhealCharacteristics()`.
- D6b: `getListVitalSigns({ query: { exam_id } })`. Form thêm gọi `addVitalSigns`.
- D6c: `getListLesionDetails`, `addLesionDetailsBulk({ body: { exam_id, items } })`, `updateLesionDetailByType`, `deleteLesionDetailByType` (path có `record_type`).
  - **Dùng bản `...ByType`.** Bản không có `ByType` là đường dẫn alias cũ.

## 3.7 D6e Cận lâm sàng, D6f Test kích thích, D6g Đơn thuốc

**Phụ thuộc:** 3.5.

- D6e: `getLabResults`, `upsertLabResults`. Đây là **nhập kết quả**, không phải chỉ định xét nghiệm. Màn `lab-order` cũ không dùng nữa.
- D6f:
  - `getStimulationTestSession` và `upsertStimulationTestSession` (thông tin ngừng thuốc trước test);
  - bảng kết quả từng nghiệm pháp: `createStimulationTestResults`, `updateStimulationTestResult`, `deleteStimulationTestResult`;
  - loại nghiệm pháp lấy từ `getTestTypes()`.
- D6g:
  - `getPrescriptions({ query: { record_id } })`. BE **bắt** có ít nhất một bộ lọc, không có thì trả 1002;
  - `createPrescription`, `updatePrescription`;
  - thuốc lấy từ `getMedicines()`. DB seed chưa có thuốc: làm 5.4 hoặc tạo bằng API;
  - chỉ dẫn ngừng thuốc: `getStopMedication`, `upsertStopMedication`.
- D6d (mức độ hoạt động, PROMs): đã nối `getActivityAssessment`/`upsertActivityAssessment` và `getProms`/`upsertProms` (cùng nhận `exam_id`; chỉ phiên khám MAN, hồ sơ CAP bị từ chối). Chưa có dữ liệu thì BE trả 404, FE coi là "chưa lưu".

## 3.8 D7 Diễn biến tại nhà của bệnh nhân

**Phụ thuộc:** không (BE đủ). Có thể làm song song với 3.1.

- Màn có sẵn: `src/app/(doctor)/patient/[id]/uas7.tsx` và `lesions.tsx`. Đổi nguồn dữ liệu, giữ giao diện.
- UAS7: `getUas7ScoresByPatient`, `getUas7CyclesByPatient`, `getUas7CycleDetail`.
- Tổn thương: `getMyLesionEpisodes({ query: { chronic_record_id } })`, `getLesionEpisode`, `getLesionLocations`, `getLesionPhotos`.
- Sàng lọc phản vệ: `triageService.listRedAlerts`.
- AAS7: chờ BE-5.
- Xem cách tính tuần của UAS7 ở task 1.5.

## 3.9 D8 Tệp đính kèm hồ sơ

**Phụ thuộc:** 3.4.

- Viết vào `src/doctor/components/medical-record/tabs/files-tab.tsx` (tab "Tệp" của D3, đã có sẵn).
- `mediaService.getAttachments({ query: { record_id } })`, `createAttachment`, `deleteAttachment`.
- Upload: body là `FormData` với field **`file`**. Metadata đi trong **query**: `record_id`, `purpose_category`, `file_description`. Ảnh tối đa 10MB (lỗi 1006).
- Trên React Native:
  ```ts
  const form = new FormData();
  form.append('file', { uri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob);
  await mediaService.createAttachment({ query: { record_id: String(recordId) }, body: form });
  ```
- Ảnh tải về qua `file_url` (link có ký, không cần token): dùng thẳng với `expo-image`.
- Màn có sẵn `record/[id]/photos` dùng lại được phần lưới ảnh và xem ảnh.
