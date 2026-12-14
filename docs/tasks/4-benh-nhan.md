# Giai đoạn 4: Bệnh nhân (màn P1–P14)

Mỗi mục là một task. Người nhận chỉ đọc mục của mình, cùng `RULES.md`. Nhiều mục là **màn mới**: dùng lại component trong `src/patient/components/` và `src/shared/components/ui/`.

Bệnh nhân cần **hồ sơ MAN** thì mới có UAS7 và đợt tổn thương. Cách tạo xem task 1.5, mục "Dữ liệu để thử". `patient_id` của bệnh nhân là `getCurrentSession()?.personId`.

---

## 4.1 Đợt tổn thương da, bản đồ vị trí, ảnh (P6–P10)

**Phụ thuộc:** không (BE đủ). **Độ khó:** khó (4–5 màn mới, upload ảnh).

| Màn | Nội dung | API |
|---|---|---|
| P6 Danh sách đợt | danh sách đợt bùng phát, nút "+" | `lesionsService.getMyLesionEpisodes({ query: { chronic_record_id } })` |
| P7 Tạo, sửa đợt | ngày khởi phát, mô tả, bối cảnh, thuốc dùng gần lúc khởi phát | `createLesionEpisode`, `editLesionEpisode`, `deleteLesionEpisode` |
| P8 Chi tiết đợt | hình cơ thể; chạm để thêm vị trí, chạm vị trí để xem ảnh | `getLesionEpisode`, `getLesionLocations({ query: { episode_id } })`, `createLesionLocation`, `editLesionLocation`, `deleteLesionLocation` |
| P9 Ảnh theo vị trí | dòng thời gian ảnh, so sánh trước/sau, sửa điểm | `getLesionPhotos({ query: { location_id } })`, `editLesionPhoto`, `deleteLesionPhoto` |
| P10 Chụp, tải ảnh | camera hoặc thư viện, upload, gắn vào vị trí kèm điểm | `mediaService.createAttachment`, rồi `lesionsService.createLesionPhoto` |

- Module mới: `src/patient/api/lesions.ts`. Route mới: `src/app/(patient)/lesions/...`. Thêm lối vào từ `/today` hoặc tab `/records`; hỏi trưởng nhóm chọn chỗ nào.
- Dùng lại:
  - hình cơ thể từ `/record/map` (`src/patient/pages/record/map.tsx` và component nó dùng);
  - lưới và trình xem ảnh từ `/record/photos`;
  - chọn ảnh bằng `expo-image-picker` (đã có).
- Lấy `chronic_record_id`: gọi `uas7Service.checkUas7Eligibility()`, đọc `active_record_id` (là id hồ sơ MAN đang hoạt động). Gặp 9994 thì hiện "chưa có hồ sơ", như task 1.5.
- **Ảnh tổn thương gồm 2 bước:**
  1. `createAttachment` (FormData, field `file`; query `record_id` là id hồ sơ MAN, `purpose_category`), lấy về `attachment_id`;
  2. `createLesionPhoto({ body: { attachment_id, episode_id, location_id, captured_at, progression_stage, ...điểm } })`.

  Bước 2 lỗi thì **xoá attachment** đã tải (`deleteAttachment`) để không sót file mồ côi.
- Giá trị cố định:
  - `time_unit`: `"hour"` hoặc `"day"`;
  - `progression_stage`: `"start"`, `"peak"` hoặc `"normal"`;
  - điểm NRS (`diem_ngua_nrs`, `diem_dau_nrs`, `diem_bong_rat_nrs`) từ 0 đến 10.
- ID trong nhóm tổn thương là **chuỗi** (`episode_id: string`).
- Mã RN cho FormData: xem task 3.9 trong `3-bac-si-ho-so.md`.

**Đã làm (2026-12-14)**
- Lối vào là thẻ "Tổn thương da" trên trang `/today`, mở `/lesions`.
- Bản đồ cơ thể là hình SVG đơn giản mới (`src/patient/components/lesions/body-map.tsx`), vì `/record/map` thực ra là bản đồ mục khai báo, không có hình cơ thể.
- `body_location` lưu dạng "<vùng> (trước|sau)", ví dụ "Ngực phải (trước)". Hình cơ thể theo kiểu biểu đồ Lund–Browder: một đường viền người liền, chia vùng bằng nét mảnh. Vùng theo Lund–Browder (đầu, cổ, thân trước/sau, mông, sinh dục, cánh tay, cẳng tay, bàn tay, đùi, cẳng chân, bàn chân), thân chia nhỏ hơn (ngực/lưng trên trái phải, bụng trên/thắt lưng, bụng dưới), mặt trước thêm mí mắt và môi (vị trí phù mạch trong BA mạn). Lưỡi và thanh quản không vẽ được trên hình da.
- Upload ảnh 2 bước, `purpose_category` là `'LESION_PHOTO'`; bước 2 lỗi thì xoá attachment vừa tạo.
- Giới hạn ảnh của BE là 5MB (spec ghi 10MB); ảnh chọn với quality 0.7.

## 4.2 Hồ sơ bệnh án của tôi (P11–P14)

**Phụ thuộc:** BE-4 (một phần). **Độ khó:** trung bình (3 màn mới, chỉ xem).

| Màn | API |
|---|---|
| P11 Danh sách (tab `/records`) | `medicalRecordsService.getPatientRecordHistory({ params: { patient_id } })` |
| P12 Chi tiết hồ sơ | `getMedicalRecord`, `examsService.getListExams({ query: { record_id } })`, `mediaService.getAttachments` / `createAttachment` / `deleteAttachment` |
| P13 Chi tiết phiên khám (chỉ xem) | `getExamDetails`, `getListVitalSigns`, `getListLesionDetails`, `getLabResults`, `getStimulationTestSession` |
| P14 Đơn thuốc | `prescriptionsService.getPrescriptions({ query: { record_id } })`, `getStopMedication`, `catalogsService.getMedicine` |

- **Biết trước:** `history` **chỉ trả hồ sơ đã có phiên khám**. Hồ sơ mới tạo sẽ không hiện cho đến khi BE-4 xong. Màn rỗng thì nói rõ: "Hồ sơ sẽ hiện sau lần khám đầu tiên."
- `src/patient/pages/home/records.tsx` hiện đang gọi `getMyRecords` (mock) và có nút "Bắt đầu khai báo" (luồng của BE-8). Có URL thì thay danh sách bằng dữ liệu P11, **ẩn** nút khai báo.
- Tab "UAS7/PROMs" trong P13: chờ BE-5.

## 4.3 Lịch sử và chu kỳ UAS7 (P3, P4)

**Phụ thuộc:** 1.5. **Độ khó:** trung bình.

- P3: biểu đồ điểm theo ngày và danh sách chu kỳ 7 ngày, có nút tạo chu kỳ mới. API: `getUas7ScoresByPatient`, `getUas7CyclesByPatient`, `createUas7Cycle({ params: { patient_id }, body: { start_date } })`.
  - Trùng thời gian với chu kỳ đang chạy thì nhận `UAS7_OVERLAPPING_CYCLE` (9996).
- P4: 7 ô ngày và tổng UAS7, sửa điểm từng ngày, nút huỷ hoặc hoàn thành chu kỳ. API: `getUas7CycleDetail({ params: { id } })`, `updateUas7CycleStatus({ body: { cycle_status } })` với `"HOAN_THANH"` hoặc `"HUY"` (đang chạy là `"DANG_THEO_DOI"`). Chuyển trạng thái sai thì nhận `UAS7_INVALID_CYCLE_STATUS_TRANSITION`.
- Biểu đồ: dùng `react-native-svg` (đã có), không thêm thư viện chart.

## 4.4 Trang chủ bệnh nhân (P1)

**Phụ thuộc:** 1.1, 1.5. **Độ khó:** dễ.

- `/today` hiện thẻ chào (tên từ 1.1) và thẻ UAS7 hôm nay. Thẻ UAS7 đọc `checkUas7Eligibility`: `scored_today` cho biết đã chấm chưa, `current_day_in_cycle` là ngày thứ mấy của chu kỳ.
- Cảnh báo sàng lọc gần nhất: `triageService.listRedAlerts({ query: { patient_id } })`.
- `getTodayOverview` (tiến độ khai báo, lịch hẹn): giữ mock, BE không có.

## 4.5 Bị chặn, chưa làm

- Nhật ký AAS (P5, `/diary/aas7`): BE-5.
- Thông báo, hộp thư (C4, `/inbox`), cài đặt thông báo, token FCM: BE-5.
- Khai báo bệnh án (`/record/step`, phần lâm sàng của `/intake/*`): BE-8.
- Lịch hẹn (`/appointment`): BE không có trong spec.
