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
- Phần design có mà backend chưa có được khai báo trong `scripts/api/design-overlay.json`. `npm run api:types` ghép file này với `openapi.json` của backend. Khi backend làm xong, bản của backend được dùng, và lệnh in ra mục nào xoá được khỏi overlay.
- Trường design ghi `[O]` trong body được khai báo `required` trong overlay, nên thiếu thì `tsc` báo lỗi. Trường được phép để trống thì có `nullable`: gửi `null`, không bỏ trường.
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

### 7.5 Trạng thái phiên khám bên bệnh nhân

**Phụ thuộc:** không. **Độ khó:** dễ.

- P12 (danh sách phiên khám) và P13: hiện nhãn trạng thái, dùng `exam.status` và `EXAM_STATUS_LABEL` của `src/doctor/api/exams.ts`. `null` thì ẩn nhãn.
- Phiên `draft`: P13 ghi "Bác sĩ chưa hoàn tất phiên khám này, nội dung còn có thể thay đổi."

---

## Huy

### 7.6 Bác sĩ xem báo cáo trước tái khám

**Phụ thuộc:** không (dùng chung type với 7.4). **Độ khó:** TB.

- Khi mở phiên khám MAN lần N (D6), đọc báo cáo của phiên **liền trước** trong cùng hồ sơ: lấy id từ `listExams(recordId)`, gọi `preVisitReportService.getPreVisitReport`.
- 404: ghi "Bệnh nhân chưa gửi báo cáo trước tái khám." Phiên đầu tiên hoặc hồ sơ CAP: không hiện thẻ.
- Thẻ chỉ xem: dùng thuốc, lý do, tác dụng phụ, đáp ứng, câu hỏi cho bác sĩ (làm nổi bật), ngày gửi.
- Nhãn tiếng Việt của các giá trị đặt ở `src/shared/constants/pre-visit-report.ts` để 7.4 dùng chung. Ai làm trước thì tạo file này.
- Design gợi ý dùng `medication_adherence` để điền sẵn mức tuân thủ ở D6d. Request của `/activity-assessments` chưa có trường này, nên chưa làm.

### 7.8 Bác sĩ xem nhật ký AAS7

**Phụ thuộc:** không. **Độ khó:** TB.

- API: `AAS7_SCORE_LIST_PATIENT_SCORES` (`aas7Service.getAas7ScoresByPatient`, có `from_date`, `to_date`).
- Tab "Diễn biến tại nhà" (`home-tab.tsx`): thêm phần AAS7 cạnh UAS7, 7 ngày gần nhất, điểm ngày 0–12, tổng tuần 0–84. Không có bản ghi nào thì ẩn cả phần.

---

## Tuyển

### 7.7 Nhật ký AAS7 của bệnh nhân bằng API thật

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

3.2, 3.3, 6.11, 6.13, 6.15 (đã gắn vào P13), 6.16: code đã merge, ghi chú nói chưa thử trên máy. Chạy cả có URL và mock, ghi kết quả vào CHECKLIST.

---

## Hằng

### Việc còn lại của đợt 2: 6.1–6.5

Chưa có nhánh hay PR nào trên GitHub tính đến 2026-12-20. Nếu đã làm ở máy thì push lên. Mô tả trong `6-dot-2-benh-nhan-admin.md`, có hai thay đổi:

- 6.4: **không** ẩn `/diary/aas7` nữa, vì design đã có API (7.7 của Tuyển).
- 6.2: sai mật khẩu hiện tại là 401 kèm mã 1007. Màn dùng chung đã xử lý.

---

## Cần nhóm chốt

1. Bệnh nhân tự điền biểu mẫu: theo design, `FORM_CREATE_RECORD`, `FORM_GET_ANSWERS`, `FORM_UPDATE_ANSWERS` cho phép bệnh nhân điền các mục dành cho mình (BE-8). Có thể nối luồng `/intake/*` vào đây. Chưa giao cho ai: cần chốt luồng và template trước.
2. Người chưa từng khám nên chưa có mã HIS: theo design thì không tự đăng ký được. Nếu bệnh viện muốn cho phép thì phải sửa design trước.
