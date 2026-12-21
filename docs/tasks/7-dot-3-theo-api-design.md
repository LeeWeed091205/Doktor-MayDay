# Đợt 3: làm theo API Design (từ 2026-12-20)

Nhóm BE đã gửi bản **API Design - IT4788** mới (170 API). Từ đợt này, **API Design là chuẩn**: FE code theo design, kể cả chỗ `backend/` chưa có. BE sẽ code theo design sau.

Ai làm và tiến độ: `CHECKLIST.md`, mục "Đợt 3". Đọc kèm `RULES.md`.

## Design khác gì bản cũ

| Phần | Khác | Task |
|---|---|---|
| Mã phản hồi | 13 mã 1000–1012, bỏ hết mã 99xx | 7.1 (xong) |
| Phiên khám | thêm `status` (`draft`, `completed`) ở tạo, sửa, chi tiết, danh sách, lịch sử; lọc danh sách theo `status` | 7.3 (xong, bác sĩ), 7.5 (bệnh nhân) |
| Báo cáo trước tái khám (B.9) | API mới: `GET`, `PUT /exams/{exam_id}/pre-visit-report` | 7.4 (bệnh nhân), 7.6 (bác sĩ) |
| Nhật ký AAS7 | API mới: `POST`, `PUT`, `GET /aas7-scores` | 7.7 (bệnh nhân), 7.8 (bác sĩ) |
| Đăng ký bệnh nhân | thêm `his_code`, bắt buộc | 7.9 (xong) |
| Trường bắt buộc `[O]` | nhiều trường BE để tuỳ chọn nhưng design bắt buộc | 7.9 (xong) |
| Chi tiết hồ sơ | các trường chung nằm trong `record` | 7.3 (xong) |

## Gọi API mà backend chưa có

- Type và hàm của các API mới đã có sẵn trong `src/shared/api/services/`: `preVisitReportService`, `aas7Service`. Xem bằng `npm run -s api:show -- <mã>` như mọi API khác.
- Phần design có mà backend chưa có được khai báo trong `scripts/api/design-overlay.json`. `npm run api:types` ghép file này với `openapi.json` của backend. Khi backend làm xong, bản của backend được dùng, và lệnh in ra mục nào xoá được khỏi overlay. Từ 2026-12-21 BE mới đã có đủ các API này, nên overlay chỉ còn trường bắt buộc, giá trị cho phép và `record` lồng của chi tiết hồ sơ.
- Trường design ghi `[O]` trong body được khai báo `required` trong overlay, nên thiếu thì `tsc` báo lỗi. Trường có danh sách giá trị thì khai `enum`, gửi giá trị lạ `tsc` cũng báo. Trường được phép để trống thì có `nullable`: gửi `null`, không bỏ trường.
- Từ tối 2026-12-21, `backend/` trong repo là bản BE mới nhất và có đủ API của đợt 3: thử với BE thật trên máy mình (`cd backend && docker compose up -d --build`, dữ liệu: `npm run backend:seed:bulk`).
- Backend chưa có API thì màn báo lỗi bình thường khi gọi. Không viết code lách, không giữ dữ liệu giả ở bản có URL. Nhánh mock (không có URL) phải chạy được đủ các trạng thái, để thử giao diện ngay.
- Trong PR, ghi rõ phần nào mới thử bằng mock và phần nào đã thử với BE.

---

## Mạnh

### 7.1 Mã phản hồi theo design (xong 2026-12-20)

- `src/shared/api/response-codes.ts`: hằng `ResponseCode` và câu tiếng Việt của 13 mã. `isApiError(error, ResponseCode.X)` trong `client.ts` để so mã.
- BE và design đều không trả tên lỗi (`error_key`) nữa. `src/shared/api/conflicts.ts` ghi API nào chỉ có **một** lỗi trùng hoặc xung đột (1005); với các API đó `ApiError.errorKey` vẫn được điền. API có nhiều lỗi 1005 thì `errorKey` là `undefined`, màn phải tự phân biệt theo ngữ cảnh.
- Trước khi sửa, app vẫn chờ mã 9998 nên không tự làm mới token và không mở màn hết phiên khi BE trả 1002.
- Đã đổi mọi chỗ bắt mã cũ ở admin, bác sĩ, bệnh nhân, điều dưỡng. Nhật ký UAS7 bỏ phần xử lý tạm của BE-17: 409 ở bước kiểm tra nghĩa là chưa có hồ sơ mạn.

### 7.2 Ghép API Design vào lớp API (xong 2026-12-20)

`scripts/api/load-spec.mjs` và `scripts/api/design-overlay.json`, xem mục "Gọi API mà backend chưa có".

### 7.3 Trạng thái phiên khám bên bác sĩ, gắn điểm vào P13 (xong 2026-12-20)

- `src/doctor/api/exams.ts`: `status` (`draft`, `completed`, hoặc `null` khi BE chưa trả).
- Thẻ phiên khám trong D3 có nhãn "Đang khám" hoặc "Đã hoàn tất". D6 có nút "Hoàn tất phiên khám": hỏi lại, lưu các ô đang nhập và gửi `status: 'completed'`. BE chưa ghi nhận thì màn nói rõ.
- `getMedicalRecord` đọc được cả `record` lồng (design) lẫn dạng phẳng (BE hiện tại).
- `ExamScoresCard` (6.15) đã gắn vào P13.

### 7.9 Mã HIS khi đăng ký và các trường bắt buộc khác (xong 2026-12-20)

Ban đầu giao cho Hằng, Mạnh làm thay. Nhóm chốt làm đúng theo sheet, không chờ BE xác nhận.

- Đăng ký (có URL): bước "Tạo tài khoản" có ô "Mã bệnh nhân HIS" bắt buộc, điền sẵn mã đã nhập ở BN-10. Chọn "Lần đầu" ở BN-10 thì có dòng báo trước là vẫn cần mã.
- BN-10 (có URL): design không có API tra mã HIS, nên nhập mã xong đi tiếp và tự điền thông tin. Trước đó app tra trong dữ liệu mẫu, nên mã thật luôn bị báo "không tìm thấy".
- Sửa điểm UAS7 gửi đủ bốn trường (`updateDailyScore` trong `src/doctor/api/uas7.ts`, dùng chung cho bác sĩ và bệnh nhân).
- Sàng lọc báo động đỏ, kết quả test kích thích, đơn thuốc, tạo câu hỏi: gửi đủ trường bắt buộc. Form đơn thuốc bắt nhập liều dùng và thời gian dùng.
- Chi tiết từng chỗ sheet chưa khớp: BE-28 trong `BE-requests.md`.

---

## Ly

### 7.4 Báo cáo trước tái khám của bệnh nhân (B.9)

**Phụ thuộc:** không. **Độ khó:** khó. Bật plan mode trước.

- API: `MEDICAL_RECORDS_GET_PRE_VISIT_REPORT`, `MEDICAL_RECORDS_UPSERT_PRE_VISIT_REPORT` (`preVisitReportService`). `exam_id` là phiên khám **trước**: thuộc hồ sơ MAN, `status` là `completed`, có ngày tái khám.
- Trong workbook không có sheet "B.9 BÁO CÁO TRƯỚC TÁI KHÁM" mà design nhắc tới. Làm theo cột Input của API; nếu nhóm gửi sheet B.9 thì đối chiếu lại câu chữ.
- File mới: `src/patient/api/pre-visit-report.ts`, `src/patient/pages/my-records/pre-visit-report.tsx`, route `my-records/[id]/exams/[examId]/pre-visit-report`.
- Lối vào: một thẻ ở P13, sau "Kết luận và dặn dò". Chỉ hiện khi phiên khám là MAN, đã hoàn tất và có `followUpDate`.
- Form:

  | Câu | Trường | Giá trị |
  |---|---|---|
  | Dùng thuốc thế nào | `medication_adherence` | `dung_deu`, `dung_khong_deu`, `tu_dung_thuoc`, `khong_duoc_ke_don` |
  | Vì sao (chọn nhiều) | `non_adherence_reasons` | `quen_uong`, `tu_dung_giam_lieu`, `tac_dung_phu`, `dung_khong_do`, `khong_mua_duoc`, `khac` |
  | Lý do khác | `non_adherence_other_reason` | chữ, bắt buộc khi chọn `khac` |
  | Có tác dụng phụ không | `has_side_effects`, `side_effects_description` | mô tả bắt buộc khi "Có", tối đa 1000 ký tự |
  | Đáp ứng điều trị | `treatment_response` | `het_trieu_chung`, `do_nhieu`, `do_mot_phan`, `khong_do`, `nang_hon` |
  | Câu hỏi cho bác sĩ | `question_for_doctor` | tối đa 2000 ký tự, không bắt buộc |

- "Vì sao" chỉ hiện, và bắt buộc ít nhất một lý do, khi chọn `dung_khong_deu` hoặc `tu_dung_thuoc`. Trường hợp khác thì không gửi trường này.
- `PUT` ghi đè toàn bộ: luôn gửi đủ các trường của form.
- `GET` trả 404: chưa gửi lần nào, mở form trống. `locked: true`: chỉ xem, ghi "Bác sĩ đã mở phiên tái khám nên không sửa được nữa."
- `PUT` trả 1005 có ba nguyên nhân (báo cáo đã khoá, phiên khám chưa hẹn tái khám, hồ sơ đã đóng). Đọc lại bằng `GET`: nếu `locked` thì chuyển sang chỉ xem; nếu không thì ghi "Chưa gửi được: phiên khám chưa hẹn tái khám hoặc hồ sơ đã đóng."
- Mock: có phiên chưa gửi, đã gửi và đã khoá.
- Thử với BE thật (sau `backend:seed:bulk`, mật khẩu `Patient@123`): `0912345678` có phiên gần nhất đã hoàn tất, chưa gửi báo cáo; `0911000005` có báo cáo đã khoá ở phiên 3. BE khoá báo cáo ngay khi bác sĩ tạo phiên khám sau, kể cả phiên còn `draft`.

### 7.5 Trạng thái phiên khám bên bệnh nhân

**Phụ thuộc:** không. **Độ khó:** dễ.

- P12 (danh sách phiên khám) và P13: hiện nhãn trạng thái, dùng `exam.status` và `EXAM_STATUS_LABEL` của `src/doctor/api/exams.ts`. `null` thì ẩn nhãn.
- Phiên `draft`: P13 ghi "Bác sĩ chưa hoàn tất phiên khám này, nội dung còn có thể thay đổi." Thử với BE thật: `0911000005`, phiên 4.

---

## Huy

### 7.6 Bác sĩ xem báo cáo trước tái khám (xong 2026-12-20)

**Phụ thuộc:** không (dùng chung type với 7.4). **Độ khó:** TB.

- Khi mở phiên khám MAN lần N (D6), đọc báo cáo của phiên **liền trước** trong cùng hồ sơ: lấy id từ `listExams(recordId)`, gọi `preVisitReportService.getPreVisitReport`.
- 404: ghi "Bệnh nhân chưa gửi báo cáo trước tái khám." Phiên đầu tiên hoặc hồ sơ CAP: không hiện thẻ.
- Thẻ chỉ xem: dùng thuốc, lý do, tác dụng phụ, đáp ứng, câu hỏi cho bác sĩ (làm nổi bật), ngày gửi.
- Nhãn tiếng Việt của các giá trị đặt ở `src/shared/constants/pre-visit-report.ts` để 7.4 dùng chung. Ai làm trước thì tạo file này.
- Design gợi ý dùng `medication_adherence` để điền sẵn mức tuân thủ ở D6d. Request của `/activity-assessments` chưa có trường này, nên chưa làm.

### 7.8 Bác sĩ xem nhật ký AAS7 (xong 2026-12-20)

**Phụ thuộc:** không. **Độ khó:** TB.

- API: `AAS7_SCORE_LIST_PATIENT_SCORES` (`aas7Service.listAasScores`, có `from_date`, `to_date`).
- Tab "Diễn biến tại nhà" (`home-tab.tsx`): thêm phần AAS7 cạnh UAS7, 7 ngày gần nhất, điểm ngày 0–12, tổng tuần 0–84. Không có bản ghi nào thì ẩn cả phần.

---

## Tuyển

### 7.7 Nhật ký AAS7 của bệnh nhân bằng API thật (xong 2026-12-21)

**Phụ thuộc:** không. **Độ khó:** khó.

- API: `AAS7_SCORE_CREATE_DAILY_SCORE`, `AAS7_SCORE_UPDATE_DAILY_SCORE`, `AAS7_SCORE_LIST_PATIENT_SCORES` (`aas7Service`).
- Code mới trong `src/patient/api/aas7.ts`. `src/patient/api/home.ts` là của Hằng: chỉ chuyển `AasEntry`, `getAasToday`, `saveAasDay`, `AAS_DAY_NUMBER` sang file mới.
- Màn `/diary/aas7` đang hỏi ba câu, design cần **bốn**: thêm câu `overall_severity` (mức độ chung, 0–3).

  | Màn | Trường |
  |---|---|
  | có sưng phù không | `has_swelling_episode` |
  | khoảng giờ | `onset_at` (chữ, tối đa 50 ký tự) |
  | khó chịu | `discomfort_level` |
  | hạn chế sinh hoạt | `activity_limitation` |
  | ảnh hưởng ngoại hình | `appearance_impact` |
  | mức độ chung (mới) | `overall_severity` |

- Không sưng: **không gửi** bốn điểm và `onset_at`. Có sưng: gửi đủ bốn điểm.
- Mỗi ngày một bản ghi. Mở màn thì đọc danh sách của hôm nay: có rồi thì sửa bằng `PUT`, chưa có thì `POST`. `POST` trả 1005 nghĩa là hôm nay đã có: đọc lại rồi `PUT`.
- Sheet đặt tên không thống nhất: `POST` và `PUT` trả `aas_id`, `record_id`, `onset_at`; danh sách trả `aas7_score_id`, `chronic_record_id`, `onset_time`. Map cả hai kiểu.
- Bỏ số ngày cố định `AAS_DAY_NUMBER`: tính từ ngày có bản ghi đầu tiên trong 7 ngày gần nhất.

### 7.10 Thử trên máy các màn của đợt 2

**Phụ thuộc:** không. **Độ khó:** dễ.

3.2, 3.3, 6.11, 6.13, 6.15 (đã gắn vào P13), 6.16 và nhật ký AAS7 (7.7): code đã merge, ghi chú nói chưa thử trên máy. Chạy cả có URL và mock, ghi kết quả vào CHECKLIST.

### 7.14 Đổi thứ tự mục và câu hỏi của template (xong 2026-12-21, Mạnh làm thay)

**Phụ thuộc:** không. **Độ khó:** dễ. Chuyển từ Huy, vì Tuyển đã làm 6.11.

- Phần còn thiếu của 6.11. API: `FORM_UPDATE_SECTION`, `FORM_UPDATE_QUESTION`, trường `order`.
- Thêm nút lên và xuống ở thẻ "Cấu trúc" của màn chi tiết template (`src/admin/api/backend/template-editor.ts`). Đổi chỗ hai mục cạnh nhau là hai lời gọi: lời gọi sau lỗi thì đọc lại template.
- `FORM_UPDATE_QUESTION` bắt buộc có `options`: gửi lại các lựa chọn hiện có, kèm `id`.

### 7.19 Câu hỏi phụ và lựa chọn "Không có" trong biểu mẫu (xong 2026-12-21, Mạnh làm thay)

**Phụ thuộc:** không. **Độ khó:** TB. Làm trước 7.14 và 7.10, vì Huy dùng lại ở 7.12.

Template `CAP_TU_KHAI` của BE dùng hai quy ước mà `RecordForm` chưa xử lý, nên hiện mọi câu lúc nào cũng hiện và "Không có" chọn được cùng "Khó thở".

- File: `src/doctor/api/record-forms.ts` (logic, viết thành hàm thuần) và `src/doctor/components/medical-record/record-form.tsx`.
- **Câu hỏi phụ:** câu có `parent_question_id` và `show_if_answer` dạng `{"value": "co"}` chỉ hiện khi câu cha đang chọn lựa chọn có `option_value` đó (câu cha `checkbox`: có chọn giá trị đó). Câu cha đang ẩn thì câu con cũng ẩn. Ví dụ: `CAP_A7_CHI_TIET` chỉ hiện khi `CAP_A7_DA_DIEU_TRI` là `co`.
  - Câu đang ẩn: không báo thiếu dù bắt buộc, và khi lưu thì gửi trống để BE xoá câu trả lời cũ.
  - `show_if_answer` không có `value`, hoặc chỉ có `condition_rules`: BE chưa dùng, cứ hiện câu hỏi.
- **"Không có":** trong câu `checkbox`, lựa chọn có `option_value` là `khong_co` loại trừ các lựa chọn khác. Chọn nó thì bỏ các lựa chọn kia, chọn lựa chọn khác thì bỏ nó. BE không tự chặn.
- Thử với BE thật: tab "Biểu mẫu" của một hồ sơ theo `CAP_TU_KHAI`. Bác sĩ tạo hồ sơ này ở "Hồ sơ mới", chọn template, cho bệnh nhân chưa có hồ sơ mở.

---

## Hằng

### 7.11 Bệnh nhân sửa thông tin cá nhân (đã có sẵn, không phải làm)

Mục này ghi nhầm: màn đã có từ 2026-12-14, dùng chung cho cả 4 vai trò (`src/shared/pages/profile/`). Ở tab "Cá nhân" của bệnh nhân là hai dòng "Sửa thông tin cá nhân" (`PROFILE_PERSON_PUT`) và "Thông tin hành chính y tế" (`PROFILE_PATIENT_PUT`).

### 7.17 Bệnh nhân tự tạo hồ sơ (xong 2026-12-21, Mạnh làm thay)

**Phụ thuộc:** bước cuối của hồ sơ CAP mở màn khai báo của 7.12 (Huy). Phần MAN và danh sách hồ sơ thử được khi BE đẩy bản mới (xem dưới); code thì làm được ngay. **Độ khó:** TB.

- BE đã chốt: bệnh nhân được tự tạo hồ sơ, cả CAP và MAN. API là `FORM_CREATE_RECORD`, `POST /medical_records` (**gạch dưới**). `POST /patients/{id}/medical-records` chỉ dành cho bác sĩ và admin. Đã có hàm `createFormRecord` trong `src/doctor/api/record-forms.ts`: dùng lại.
- Màn mới `src/patient/pages/my-records/create.tsx`, route `my-records/new`; code gọi API trong `src/patient/api/create-record.ts`. Lối vào khi có URL:
  - nút "Bắt đầu khai báo" ở "Hồ sơ của tôi" lúc danh sách trống (`MyRecordCards`, hiện đang ghi "Hồ sơ sẽ hiện sau lần khám đầu tiên");
  - nút khai báo ở màn "Hôm nay".

  Bản có URL không mở `/intake/identity` từ hai chỗ này nữa: màn đó là luồng đăng ký tài khoản.
- Một câu hỏi: "Bạn bị nổi mề đay hoặc phù mạch đã quá 6 tuần chưa?". Rồi → `MAN`; chưa → `CAP`. Hiện loại vừa chọn và hỏi lại trước khi tạo, vì tạo xong bệnh nhân không đổi được loại.
- `template_id` (BE chốt tối 2026-12-21):
  - **CAP:** gửi cố định `CAP_TU_KHAI`, mã BE seed trong `V7__seed_acute_self_report_template.sql`. Không cần gọi danh sách template.
  - **MAN:** không gửi. Bệnh nhân mạn khai bằng các màn riêng (đợt tổn thương, UAS7, AAS7), không qua biểu mẫu.
  - BE **sắp** bỏ bắt buộc `template_id`. Trước đó, MAN không gửi thì bị 1001 và type sinh ra vẫn đòi trường này. Làm CAP trước; Mạnh sinh lại API khi BE đẩy bản mới rồi báo Hằng.
  - `createFormRecord` trong `src/doctor/api/record-forms.ts` đang nhận `templateId` bắt buộc: đổi thành tuỳ chọn, giữ nguyên cách bác sĩ gọi. Nhắn Tuyển trước, vì Tuyển đang sửa file này (7.19).
- Đã thử bằng API với BE thật (2026-12-21): tạo được cả CAP và MAN, hồ sơ mới có `status` là `pending`. Với hồ sơ MAN, `active_record_id` có ngay, chấm UAS7, AAS7 và ghi khai báo được luôn.
- Tạo xong:
  - `CAP`: mở màn khai báo của 7.12 với `medical_record_id` vừa nhận.
  - `MAN`: màn "Đã tạo hồ sơ" với các việc làm tiếp, đều là màn đã có: đợt tổn thương và ảnh (`/lesions`), nhật ký UAS7 (`/diary`), AAS7 (`/diary/aas7`, 7.7).
- Mỗi bệnh nhân chỉ có **một** hồ sơ đang mở, bất kể loại. API trả 1005 khi đã có hồ sơ mở, hoặc khi `CAP_TU_KHAI` bị tắt: đọc lại danh sách hồ sơ; có hồ sơ mở thì ghi "Bạn đang có một hồ sơ chưa đóng, nên chưa tạo thêm được.", không có thì ghi "Mẫu khai báo đang tạm khoá. Bạn thử lại sau hoặc liên hệ phòng khám.".
- **Danh sách "Hồ sơ của tôi" (BE-4):** BE sắp cho bệnh nhân gọi `GET /medical-records` và chỉ trả hồ sơ của chính họ. Đổi `getMyRecordList` (`src/patient/api/my-records.ts`): lấy danh sách từ `MEDICAL_RECORDS_LIST_MEDICAL_RECORDS`, ghép số phiên và lần khám gần nhất từ lịch sử như hiện nay. Hồ sơ chưa có phiên khám ghi "Chưa có phiên khám". Máy chủ cũ trả 1003 thì chỉ dùng lịch sử, như bây giờ. **Không** cần lưu id hồ sơ trên máy hay lấy từ `eligibility` nữa.
- Các bước lâm sàng của `/intake/*` (`lesion-type`, `photos`, `duration`, `compare`, `triggers`, `history`, `risk`) và `/record/*` chỉ còn dùng cho mock: tiền sử bản thân, đợt trước và chẩn đoán là API của bác sĩ, bệnh nhân gọi sẽ bị 1003. Các câu đó đi qua biểu mẫu của template.
- Mock: giữ nguyên luồng `/intake/*` hiện tại.

### 7.15 Thử trên máy phần bệnh nhân

**Phụ thuộc:** không. **Độ khó:** dễ.

- Các lời gọi đã đổi ở 7.9: sửa điểm UAS7 (tuần và chu kỳ), sàng lọc phản vệ có và không có dấu hiệu, đăng ký với mã HIS.
- Hai màn sửa thông tin cá nhân của 7.11 (mới thử trên bản web).
- 7.4, 7.5, 7.7, 7.12, 7.17 sau khi merge.
- Chạy trên Android, cả có URL và mock; có iPhone thì thử thêm. Ghi kết quả vào CHECKLIST.

---

## Huy (việc mới)

### 7.12 Bệnh nhân tự khai báo vào hồ sơ

**Phụ thuộc:** không. **Độ khó:** khó. Bật plan mode trước.

- Design cho bệnh nhân dùng `FORM_GET_TEMPLATE`, `FORM_GET_ANSWERS`, `FORM_UPDATE_ANSWERS` (BE-8).
- Bác sĩ đã có sẵn `src/doctor/api/record-forms.ts` và component `RecordForm`: dùng lại, thêm cách lọc mục theo người điền. Bệnh nhân chỉ thấy mục có `filled_by` là `patient` hoặc `both`.
- Lối vào: dòng "Khai báo của bạn" ở P12, chỉ hiện khi hồ sơ đang mở, có `template_id` và có ít nhất một mục dành cho bệnh nhân.
- Template thật để làm theo: `CAP_TU_KHAI` (10 mục A.0–A.9, đều do bệnh nhân điền, không câu nào bắt buộc; loại câu: `label`, `text`, `radio`, `checkbox`, `image_upload`). Xem bằng màn Template của admin.
- Câu hỏi phụ và lựa chọn "Không có" đã có trong `RecordForm` (7.19): pull `master` trước khi làm.
- Lưu bằng `FORM_UPDATE_ANSWERS`: chỉ gửi câu thuộc mục của bệnh nhân. Đã thử với BE thật: gửi câu của mục bác sĩ thì bị 1003. Lỗi 1003 là mục không dành cho bệnh nhân, 1005 là hồ sơ đã đóng hoặc template đang sửa: báo câu tiếng Việt, không mất phần đã nhập.
- Bệnh nhân tự **tạo** hồ sơ đã xong (7.17). Route của màn khai báo chỉ cần id của hồ sơ, không phụ thuộc phiên khám. Có route rồi thì sửa chỗ `TODO(7.12)` trong `src/patient/pages/my-records/create.tsx`: tạo xong hồ sơ cấp thì mở thẳng màn khai báo.

---

## Mạnh (việc mới)

### 7.13 API điều dưỡng theo lớp API chung (xong 2026-12-21, app điều dưỡng đã bỏ)

- `src/nurse/api/records.ts` dùng lại các hàm của bác sĩ (`src/doctor/api/`), vốn gọi qua `src/shared/api/services/`. Nhờ vậy màn điều dưỡng đọc được `record` lồng và hiện trạng thái phiên khám.
- `src/shared/api/profile.ts` (màn sửa hồ sơ của cả 4 vai trò) và trang `/dev/live` cũng chuyển sang hàm sinh, đã xoá `src/shared/api/http.ts`. Lời gọi viết tay chỉ còn ở phần cũ của bác sĩ, viết theo endpoint đoán: `worklist.ts`, `records.ts`, `attachments.ts`, `sync.ts` trong `src/doctor/api/`.
- Sau đó nhóm bỏ app điều dưỡng (2026-12-21), đã xoá `src/nurse/`.

### 7.16 Thử trên máy phần bác sĩ, gửi BE, sinh lại API theo BE mới

**Phụ thuộc:** không. **Độ khó:** TB.

- **BE mới đã chạy trên máy chủ của thầy** (kiểm tra 2026-12-21 bằng cách đọc tài liệu `/v3/api-docs`, chưa đăng nhập và chưa gọi API nào): có báo cáo trước tái khám, AAS7, `status` của phiên khám, `his_code`.
- ~~Sinh lại API theo bản mới~~ (xong 2026-12-21): hàm AAS7 là `createAasScore`, `updateAasScore`, `listAasScores`. BE đặt tên hàm xoá thông báo là `delete`, không dùng làm tên hàm được, nên `generate-services.mjs` giữ tên `deleteNotification`. Sinh lại lần sau: `BACKEND_URL=http://<máy chủ>:<cổng> npm run api:fetch && npm run api:types`. Sinh từ `backend/` trên máy mình cũng được: hai bản giống hệt nhau (kiểm tra 2026-12-21).
- ~~Xin code BE mới, chép vào `backend/`~~ (xong 2026-12-21). Repo của BE: `github.com/anhhoangtrung05/DrMayDayBackend`, nhánh `main`. Lần sau chép bản mới: chép đè, rồi áp lại `docs/tasks/backend-fixes.patch` (`git apply --directory=backend docs/tasks/backend-fixes.patch`), giữ `docker-compose.yml` và `.env.example` của nhóm.
- ~~Thử lại 7.3–7.9 với BE thật~~ (xong 2026-12-21, trên bản web; chi tiết ở CHECKLIST).
- Thử trên máy: sửa điểm UAS7, đơn thuốc, chỉ dẫn ngừng thuốc, test kích thích, hoàn tất phiên khám, thẻ 7.6 và 7.8, tạo câu hỏi ở template.
- Khi BE đẩy bản mới (bỏ bắt buộc `template_id`, mở `GET /medical-records` cho bệnh nhân): chép vào `backend/`, áp lại bản vá, sinh lại API, bỏ ép kiểu trong `createFormRecord`, thử lại tạo hồ sơ mạn và danh sách "Hồ sơ của tôi" (7.17).
- Gửi `backend-fixes.patch` cho nhóm BE.

### 7.18 Thông báo đẩy (Android)

**Tạm dừng (2026-12-21):** BE xác nhận chưa gửi qua Firebase thật, chưa có ngày. Phần app đã xong. Trong lúc đó, thông báo vẫn xem được ở hộp thư trong app.

- Design và máy chủ có `NOTIFICATIONS_SET_DEVTOKEN` (`POST /notifications/token`: `fcm_token`, `device_type`). API này chỉ **lưu** token. Đã đọc code BE mới (2026-12-21): không có Firebase và không có chỗ nào gửi thông báo đẩy, nên app chưa thể nhận được gì. Cần BE làm phần gửi và cho file `google-services.json` của project Firebase.
- **Code đã xong (2026-12-21)**: `src/shared/push/push.android.ts`; `push.ts` là bản rỗng cho web và iPhone. Tab của bác sĩ và bệnh nhân gọi `usePushNotifications`, đăng xuất gọi `releasePushToken`.
  - Sau khi đăng nhập: tạo kênh thông báo, xin quyền một lần, lấy token FCM và gửi lên máy chủ. Bấm vào thông báo thì mở hộp thư (`/notifications` hoặc `/inbox`).
  - Đăng xuất: huỷ token ở Firebase, vì design không có API xoá token. Người đăng nhập sau nhận token mới.
  - Expo Go, web, iPhone và mock: không làm gì, không báo lỗi. Expo Go trên Android không hỗ trợ thông báo đẩy.
- Còn lại, khi BE gửi `google-services.json`:
  1. Đặt file ở thư mục gốc, thêm `android.googleServicesFile` và `android.package` vào `app.json`. Tên package phải trùng với tên đăng ký trong Firebase.
  2. Build bản riêng (`npx expo run:android` hoặc EAS), cài lên máy Android, thử nhận thông báo thật.
- Chỉ làm Android: trên iPhone hàm lấy token trả token APNs, không phải FCM.
- Không đưa khoá riêng của Firebase (service account) vào repo.

---

## Cần nhóm chốt

Đã chốt hết (2026-12-21):

1. ~~Bệnh nhân có được tự tạo hồ sơ không?~~ **Được**, cả CAP và MAN → 7.17. CAP dùng template `CAP_TU_KHAI`, MAN không cần template.
2. ~~Người chưa có mã HIS có đăng ký được không?~~ **Không**, đúng như 7.9 đang làm. Không phải sửa gì.
3. ~~Có làm thông báo đẩy không?~~ **Có** → 7.18, nhưng **tạm dừng**: BE xác nhận chưa gửi qua Firebase thật (2026-12-21).

Bác sĩ tự sửa thông tin của mình: app đã có sẵn, qua `PUT /profile/person` và `PUT /profile/employee` (không phải `/person` và `/staff`).

4. ~~App điều dưỡng giữ hay bỏ?~~ **Bỏ** (2026-12-21): tập trung bệnh nhân và bác sĩ. Đã xoá `src/nurse/`. Tài khoản `dieu_duong` nếu đăng nhập thì vẫn vào app bác sĩ và bị báo không có quyền ở các màn hồ sơ; không làm thêm gì cho vai trò này.
