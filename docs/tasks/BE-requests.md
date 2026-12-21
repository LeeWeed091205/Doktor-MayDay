# Việc cần backend làm

Gửi file này cho người làm BE. FE ghi thêm vào đây khi gặp việc mới. Mỗi mục ghi: việc gì, chặn task nào, đã thử thế nào.

| Mã | Việc | Chặn task | Trạng thái |
|---|---|---|---|
| BE-1 | CORS cho bản web | thử trên web | đã sửa (2026-12-19): `SecurityConfig`, `app.cors.allowed-origin-patterns` |
| BE-2 | Danh sách có `keyword` rỗng trả 1005 | 2.x, 5.x: danh sách vai trò, tài khoản, nhân viên, người, quyền, chi nhánh trống khi chưa gõ từ khoá | đã sửa (2026-12-15; bản mới sửa bằng `LikePatternUtils`) |
| BE-3 | API tìm bệnh nhân cho bác sĩ (gap #1) | 3.1, cả giai đoạn 3 | một phần: có `GET /doctor/patients/search` và `/{id}`; chưa có tạo bệnh nhân, HIS |
| BE-4 | API "hồ sơ của tôi" cho bệnh nhân (gap #4) | 4.2, 6.6 (FE tạm gom hồ sơ từ lịch sử phiên khám, nên hồ sơ chưa khám không hiện), 7.17 | BE đã nhận làm (2026-12-21): mở `GET /medical-records` cho bệnh nhân. Chi tiết: BE-30 mục 4 |
| BE-5 | Thông báo (gap #9); AAS7, PROMs, mức độ hoạt động (gap #8) | thông báo, `/diary/aas7`, D6d | xong (thử lại với BE thật 2026-12-21) |
| BE-6 | Hồ sơ nhân viên thiếu khoa, chức danh, mã nhân viên, email | 1.1 (một phần) | chưa |
| BE-7 | Seed quyền và gán quyền cho vai trò | 2.1 (thử ma trận quyền) | chưa |
| BE-8 | Bệnh nhân có được ghi khai báo bệnh án không | 4.3, 1.6 (phần khai báo) | đóng (2026-12-21): được, cả tự tạo hồ sơ, qua `FORM_*`, chỉ các mục dành cho bệnh nhân (7.12, 7.17) |
| BE-9 | 2FA cho admin (nếu design bắt buộc) | 0.4 | chưa |
| BE-10 | Chi tiết hồ sơ thiếu tên bệnh nhân; không đổi được tiền sử gia đình từ "Có" về giá trị khác | 3.4a | chưa |
| BE-11 | Danh sách điểm UAS7 có `from_date`/`to_date` trả lỗi | 1.5, 4.3 | đã vá trong `backend/`; repo BE vẫn còn lỗi (BE-30 mục 3) |
| BE-12 | Không điền bù được ngày UAS7 trước ngày bắt đầu chu kỳ đang chạy | 1.5 | chưa |
| BE-13 | "Hôm nay" của UAS7 tính theo giờ UTC | 4.4 (lệch 1 ngày từ 0h đến 7h) | đã sửa trong `backend/docker-compose.yml` (`TZ`); repo BE chưa có (BE-30 mục 3) |
| BE-14 | Điểm UAS7 đã gắn vào chu kỳ cũ không chuyển sang chu kỳ mới tạo trùng ngày | 4.3 | chưa |
| BE-15 | Lưu quyền của vai trò (`PUT /roles/{id}/permissions`) luôn lỗi | 2.1 (nút lưu quyền) | đã vá trong `backend/`; repo BE vẫn còn lỗi (BE-30 mục 3) |
| BE-16 | Thiếu kiểm tra trùng SĐT người; trùng username trả sai mã; `detail` tiếng Anh | 2.4, 5.2, 5.4 (FE đang tự xử lý) | chưa |
| BE-17 | `GET /uas7-scores/eligibility` trả 409 (1005) trên BE deploy | 1.5, 4.4 | đóng (2026-12-20): đúng như design, 409 nghĩa là chưa có hồ sơ mạn đang mở |
| BE-18 | Tạo phiên khám (`POST /exams`) luôn lỗi: không tạo phần CAP/MAN đi kèm | 3.5, và cả 3.6, 3.7 (không có phiên khám để nhập) | đã sửa (kiểm tra 2026-12-15: `POST /exams` tạo được phiên MAN) |
| BE-19 | Lưu khám lâm sàng MAN (`PUT /chronic-exam-findings`) luôn trả 1005: cột enum bị gửi kiểu varchar | 3.6 (D6a của hồ sơ MAN) | đã sửa (kiểm tra 2026-12-15: `PUT /chronic-exam-findings` trả 1000) |
| BE-20 | Kê đơn (`POST /prescriptions`) luôn lỗi: `donthuoc.ma_phien_kham` bắt buộc nhưng API không có `exam_id` | 3.7 (D6g) | đã vá trong `backend/`: đơn gắn vào phiên khám mới nhất. Bỏ `exam_id` khỏi body cho đúng sheet (2026-12-21). Repo BE vẫn còn lỗi (BE-30 mục 3) |
| BE-23 | Lỗi 409 (mã template trùng, template đã có hồ sơ) chỉ trả `1005` chung, mất `error_key` và câu tiếng Việt | 6.10 | đóng phần `error_key`: design cũng chỉ có mã chung. FE suy ra từ API (7.1) |
| BE-24 | Tệp đính kèm không cho biết ai tải lên; bệnh nhân xoá được cả ảnh của bác sĩ | 6.8 (FE đánh dấu ảnh bệnh nhân bằng mục đích "Ảnh bệnh nhân gửi") | chưa |
| BE-25 | Báo cáo trước tái khám (`GET`, `PUT /exams/{exam_id}/pre-visit-report`) | 7.4, 7.6 | xong (thử với BE thật 2026-12-21) |
| BE-26 | Nhật ký AAS7 (`POST`, `PUT`, `GET /aas7-scores`) | 7.7, 7.8 | xong (thử với BE thật 2026-12-21) |
| BE-27 | Trạng thái phiên khám (`status`) và `his_code` khi đăng ký | 7.3, 7.5, 7.9 | xong; `his_code` nhận nhưng không lưu (BE-30 mục 5) |
| BE-28 | Các điểm chưa khớp trong sheet API Design | 7.7, 7.9 | FE đã làm theo sheet (2026-12-20), gửi BE để biết |
| BE-29 | Câu hỏi sau khi BE trả lời ngày 2026-12-21 | 7.12, 7.16, 7.17, 7.18 | đóng (2026-12-21) |
| **BE-30** | Việc cần BE làm tiếp | 7.17, 7.18 | BE đã trả lời mục 1, 2, 4 (2026-12-21); chưa trả lời mục 3, 5, 6 |

---

### BE-1. CORS

Preflight trả 200 nhưng không có `Access-Control-Allow-Origin`, nên trình duyệt chặn Expo web. App native thì không bị.

Cần một `CorsConfigurationSource`. Môi trường dev cho phép `http://localhost:8081`, các method `GET POST PUT DELETE OPTIONS` và header `Authorization, Content-Type`.

### BE-2. `keyword` rỗng làm hỏng truy vấn danh sách

Gọi không kèm `keyword`, hoặc `keyword=` rỗng, thì trả `1005 UNKNOWN_ERROR`. Log:

```
ERROR: function lower(bytea) does not exist
... where (? is null or lower(p2_0.ho_ten) like lower(('%'||?||'%')) ...
```

- Nguyên nhân: Hibernate bind tham số `null` thành `bytea`, nên Postgres không chạy được `LOWER(...)`.
- Repository bị lỗi: `BranchRepository`, `EmployeeRepository`, `PatientRepository`, `PermissionRepository`, `PersonRepository`, `RoleRepository`, `UserAccountRepository`. Tức là các endpoint `/admin/users|staff|persons|patients`, `/roles`, `/permissions` (lỗi cả khi thiếu `permission_group`) và `/branches`.
- Sửa: ép kiểu tham số, ví dụ `LOWER(CONCAT('%', CAST(:keyword AS string), '%'))` hoặc `COALESCE(:keyword, '')`. Cách khác: service đổi `keyword` rỗng thành `""` thay vì `null`.
- Thử lại: `GET /api/v1/admin/patients` (token admin, không có query) phải trả 1000.
- Làn A (2026-12-14): FE không vá. Khi có URL, các màn Vai trò, Tài khoản bác sĩ, Nhân viên, Người, Danh sách quyền và bộ lọc chi nhánh báo lỗi cho tới khi gõ từ khoá. `GET /medicines`, `/test-types`, `/wheal-characteristics` không bị.

### BE-3. Tìm bệnh nhân cho bác sĩ (gap #1)

Hiện chỉ có `/admin/patients/**`, mà bác sĩ gọi thì nhận 1009 `ADMIN_ROLE_REQUIRED`. Tab Bệnh nhân và luồng tạo hồ sơ của bác sĩ cần:
- `GET /patients?keyword=&page=&page_size=` (tìm theo tên, SĐT, mã HIS);
- `GET /patients/{id}`;
- có thể thêm `POST /patients` để bác sĩ tạo bệnh nhân mới.

### BE-4. "Hồ sơ của tôi" (gap #4)

Bệnh nhân gọi `GET /medical-records` thì nhận 1009. `GET /patients/{id}/medical-records/history` chỉ trả hồ sơ đã có phiên khám, nên hồ sơ mới tạo không hiện. Cần một API liệt kê mọi hồ sơ của bệnh nhân đang đăng nhập.

### BE-5. Thông báo, AAS7, PROMs, mức độ hoạt động

- `NotificationController` nằm ở nhánh `feat/api-100-103-notifications`, chưa có trong repo này.
- Đã có (2026-12-19): `GET/PUT /proms` và `GET/PUT /activity-assessments`, cùng nhận `exam_id`, chỉ áp dụng phiên khám MAN (CAP trả 400). FE D6d đã nối.
- Cho FE biết ngày dự kiến để xếp task.

### BE-6. Hồ sơ nhân viên

`GET /profile/employee` chỉ trả `{person_id, branch_id}`. Màn cá nhân bác sĩ (theo design) có khoa/phòng, chức danh, mã nhân viên, email. Cần BE trả thêm, hoặc team chốt bỏ các dòng đó.

### BE-7. Dữ liệu quyền

DB sau khi seed chỉ có 2 quyền (`quyenhan`), và `vaitroquyenhan` không có dòng nào. Ma trận quyền (A7) không có gì để hiển thị. Cần seed đủ danh mục quyền và quyền mặc định cho từng vai trò.

### BE-8. Bệnh nhân khai báo bệnh án

BE trả lời (2026-12-21): bệnh nhân được tự tạo hồ sơ và khai báo, dùng cho luồng cấp/mạn trong slide của thầy. FE làm ở 7.12 và 7.17.

### BE-9. 2FA admin

BE không có 2FA. FE đang bỏ qua bước 2FA khi có BE, còn mock vẫn giữ. Nếu design bắt buộc 2FA thì BE phải làm.

### BE-10. Hồ sơ bệnh án: hai lỗi nhỏ ở `MedicalRecordServiceImpl`

1. `GET /medical-records/{id}` không trả `full_name`, dù `MedicalRecordDetailResponse` có field này. `GET /medical-records` thì có trả. Hiện D3 lấy tên từ D1 qua route (`?name=`); mở D3 từ chỗ khác thì đầu màn chỉ hiện "Hồ sơ bệnh án".
2. `updateMedicalRecord`: hồ sơ đã lưu `tien_su_gia_dinh = "Co"` kèm mô tả thì không đổi sang `"Khong"` hay `"Khong ro"` được. Không gửi mô tả thì code lấy mô tả cũ (khác null), gửi `""` thì vẫn khác null, nên `validateFamilyHistory` luôn báo "Mô tả tiền sử gia đình phải để trống...". Sửa đề xuất: khi `tien_su_gia_dinh` mới khác `"Co"` thì tự đặt mô tả về null.

Ngoài ra: `PUT /medical-records/{id}` không có cách xoá một trường đã nhập (null bị bỏ qua), và không chặn sửa hồ sơ đã `completed`/`cancelled` (`TERMINAL_STATUSES` có khai báo nhưng không dùng). FE đang tự khoá hồ sơ đã đóng.

### BE-11. Danh sách điểm UAS7 lỗi khi lọc theo ngày

`GET /uas7-scores/patient/{patient_id}?from_date=2026-11-09&to_date=2026-12-13` (token bệnh nhân) trả `1005 UNKNOWN_ERROR`. Không gửi query nào thì trả 1000. Log:

```
ERROR: could not determine data type of parameter $2
```

- Nguyên nhân: cùng loại với BE-2. `DailyUasLogRepository.findByPatientIdFiltered` dùng `(:fromDate IS NULL OR ...)`, `(:cycleId IS NULL OR ...)`, nên tham số `null` không có kiểu.
- Sửa: ép kiểu (`CAST(:fromDate AS date)`, `CAST(:cycleId AS long)`) hoặc tách query theo tham số có mặt.
- FE (task 1.5) đang gọi không kèm query rồi tự lọc 5 tuần cần dùng; có `TODO(BE-11)` trong `src/patient/api/home.ts` để gửi lại ngày khi BE sửa xong.
- 2026-12-20 (6.5): BE deploy, token bệnh nhân 0912345678: `GET /uas7-scores/patient/{id}` kèm `from_date`/`to_date` (một hay cả hai) trả HTTP 500 `{"code":"1012"}`; không kèm thì 1000. Bản deploy chưa có bản sửa. Màn nhật ký UAS7 báo "không tải được" vì lỗi này, nên FE (`home.ts`) lại đọc cả danh sách rồi tự lọc.

### BE-12. Điền bù ngày trước chu kỳ đang chạy

Bệnh nhân chấm hôm nay (Chủ nhật) thì BE tạo chu kỳ 7 ngày bắt đầu từ hôm nay. Sau đó điền bù thứ Hai cùng tuần, `POST /uas7-scores` với `date` = thứ Hai, thì trả `9996 UAS7_OVERLAPPING_CYCLE`: BE muốn mở chu kỳ mới từ thứ Hai, trùng chu kỳ đang chạy.

- FE tính tuần theo lịch thứ Hai đến Chủ nhật, nên ngày "quên" trước ngày bắt đầu chu kỳ không lưu được. Nếu điền bù trước rồi mới chấm hôm nay thì được (chu kỳ bắt đầu từ ngày điền bù).
- Cần chốt: cho ghi điểm vào ngày trước chu kỳ (gắn vào chu kỳ trước, hoặc lùi ngày bắt đầu), hay chỉ cho điền bù trong chu kỳ đang chạy.
- FE hiện câu "Ngày này nằm trước chu kỳ theo dõi hiện tại nên chưa điền bù được." khi gặp lỗi này.

### BE-13. "Hôm nay" của UAS7 tính theo giờ UTC

`Uas7ServiceImpl.checkEligibility` (và ngày mặc định của `createUas7Score`) dùng `LocalDate.now()`. Container `drmayday-app` không đặt múi giờ nên là UTC. Từ 00:00 đến 07:00 giờ Việt Nam, BE vẫn coi "hôm nay" là hôm qua:

- Bệnh nhân đã chấm ngày 14/12 (giờ máy), lúc 03:20 sáng 14/12, `GET /uas7-scores/eligibility` trả `scored_today = false` và không có `current_day_in_cycle` (BE tìm chu kỳ chứa ngày 13/12).
- Sửa đề xuất: thêm `TZ: Asia/Ho_Chi_Minh` vào `environment` của service `app` trong `backend/docker-compose.yml` (và trên server deploy), hoặc dùng `LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"))`.
- FE (task 4.4) không dựa vào `scored_today`: tự xét theo danh sách điểm và ngày của điện thoại. `current_day_in_cycle` vẫn dùng, nên trong khung giờ trên có thể lệch 1 ngày.

### BE-14. Chu kỳ mới không nhận điểm đã chấm trong khoảng ngày của nó

Mỗi ngày bệnh nhân chỉ có một điểm (`uq_nhatkyuas_benhnhan_ngay`), và điểm gắn cứng vào chu kỳ đang chạy lúc ghi. Ví dụ: chấm hôm nay (BE tự tạo chu kỳ A), huỷ hoặc hoàn thành A, rồi `POST /patients/{id}/uas7-cycles` tạo chu kỳ B bắt đầu hôm nay. Khi đó:

- `GET /uas7-cycles/{B}` không có điểm hôm nay trong `logs`, `eligible_day_count` của B cũng không tính ngày đó;
- chấm lại hôm nay thì nhận `1010 UAS7_RECORD_ALREADY_EXISTS_TODAY`.

- Cần chốt: khi tạo chu kỳ, BE gắn lại các điểm chưa thuộc chu kỳ đang chạy nào trong khoảng ngày đó vào chu kỳ mới (và tính lại `cycle_day_number`), hay chặn tạo chu kỳ trùng ngày đã có điểm.
- FE (task 4.3) tạm thời: màn chi tiết chu kỳ ghép thêm điểm của bệnh nhân theo ngày (từ `getUas7ScoresByPatient`), và khi lưu thì sửa điểm sẵn có của ngày đó bằng `updateDailyScore`, bất kể nó thuộc chu kỳ nào.

### BE-15. Lưu quyền của vai trò luôn lỗi

`PUT /roles/{id}/permissions` (token admin, body `{"permission_ids":[1,2]}`) luôn trả `1005 UNKNOWN_ERROR`. Log:

```
java.lang.ClassCastException: class java.time.Instant cannot be cast to class java.time.OffsetDateTime
    at ...RolePermissionServiceImpl...(RolePermissionServiceImpl.java:65)
```

- Dòng 65 đọc kết quả `findLatestAssignedAtByRoleId`. Hibernate 6 trả cột `timestamptz` thành `Instant`, còn code ép sang `OffsetDateTime`.
- Lỗi xảy ra trong transaction nên không lưu gì: thử xong, `GET /roles/{id}/permissions` vẫn như cũ.
- Sửa: cho query trả `Instant` (hoặc `OffsetDateTime` qua `CAST`/JPQL), rồi đổi kiểu ở service.
- FE (task 2.1) gửi đúng body, và hiện câu lỗi của BE khi lưu hỏng. Thử lại: chọn quyền ở màn chi tiết vai trò, bấm lưu, mở lại thì quyền vẫn còn.

### BE-16. Kiểm tra trùng và thông báo lỗi

1. `POST /admin/persons` không chặn số điện thoại đã có: tạo được hai người cùng SĐT. FE (2.4, 5.2) đang tự tìm `GET /admin/persons?keyword=<SĐT>` trước khi tạo. Cần BE trả lỗi riêng, ví dụ `PHONE_NUMBER_ALREADY_EXISTS`.
2. `POST /admin/users` với username đã có trả `1004 INVALID_PARAMETER_VALUE` "Tên đăng nhập không hợp lệ", giống hệt username sai định dạng. Cần trả `USERNAME_ALREADY_EXISTS` để FE báo đúng "đã có người dùng".
3. Nhiều lỗi có `detail` tiếng Anh ("Medicine ID already exists", "Resource conflict"). Thuốc trùng mã và sẩn phù trùng tên dùng chung `RESOURCE_CONFLICT`. FE đang dịch theo `error_key` của từng màn; nếu BE trả `detail` tiếng Việt thì FE bớt được bảng dịch.
4. `PUT /admin/persons/{id}` và `PUT /admin/patients/{id}` bỏ qua trường không gửi, nên không xoá được một trường đã nhập (giống ghi chú ở BE-10). Form của FE để trống một ô thì BE giữ giá trị cũ.

### BE-17. `GET /uas7-scores/eligibility` lỗi 409 trên BE deploy

Trên BE deploy (`http://160.191.46.107:8090`), token bệnh nhân 0912345678, `GET /api/v1/uas7-scores/eligibility` trả HTTP 409:

```
{ "code": "1005", "message": "Request conflicts with the current resource state" }
```

- Câu lỗi này không có trong `backend/` của repo, nên BE deploy đang chạy bản khác. Với BE local (`backend/`), API này chạy đúng.
- Nguyên nhân (đã kiểm tra 2026-12-15): DB deploy chưa có hồ sơ MAN cho bệnh nhân này (chưa chạy seed lâm sàng). Đã tạo bằng admin: `POST /patients/2/medical-records` -> `record_id` 3, sau đó eligibility chạy đúng.
- Cần BE: khi thiếu hồ sơ thì trả `9994 UAS7_NO_ACTIVE_RECORD` như `backend/`, không trả 409 chung chung; và seed dữ liệu demo lên DB deploy.
- FE (trang Hôm nay, nhật ký UAS7) tạm thời: gặp 1005/409 ở API này thì bỏ qua bước kiểm tra, vẫn đọc danh sách điểm; lỗi nhật ký chỉ hiện trong ô nhật ký, không làm hỏng cả trang.

### BE-18. Tạo phiên khám luôn lỗi

`POST /exams` (token bác sĩ, body `{"record_id":3,"clinic_id":1,"exam_date":"2026-12-15"}`) trả `1004 INVALID_PARAMETER_VALUE`, với hồ sơ CAP cũng như MAN. Log:

```
ERROR: insert or update on table "phienkham" violates foreign key constraint "fk_phien_bat_buoc_man"
```

- Bảng `phienkham` có khoá ngoại bắt buộc (deferred) sang `phienkhamcap`/`phienkhamman` theo loại bệnh án. `ExamServiceImpl.createExam` chỉ lưu `phienkham`, chưa tạo dòng con, dù chú thích của hàm ghi là "initializes the matching empty CAP or MAN exam subtype".
- Sửa: trong cùng transaction, sau khi lưu phiên khám thì lưu thêm một dòng rỗng vào `phienkhamcap` hoặc `phienkhamman`.
- Để thử 3.5–3.7, FE đã tạo tạm phiên khám bằng SQL (một `phienkham` và một `phienkhamman` trong cùng transaction); các API còn lại của phiên khám chạy được trên phiên đó.

### BE-19. Lưu khám lâm sàng MAN luôn trả 1005

`PUT /chronic-exam-findings` trả `1005 UNKNOWN_ERROR` với mọi body, kể cả khi không gửi hai trường thời gian phù mạch. Log:

```
ERROR: column "thoi_gian_ton_tai_phu_mach_co_dung_thuoc" is of type thoi_gian_ton_tai_phu_mach_co_dung_thuoc_enum but expression is of type character varying
```

- Entity của `phienkhamman` map hai cột enum Postgres (`thoi_gian_ton_tai_phu_mach_co_dung_thuoc`, `thoi_gian_ton_tai_phu_mach_khong_dung_thuoc`) thành `String` thường, nên Hibernate gửi `varchar`, kể cả giá trị null.
- Sửa: khai báo kiểu enum cho hai cột (ví dụ `@JdbcTypeCode(SqlTypes.NAMED_ENUM)` hoặc `columnDefinition` kèm cast). Nên xem luôn các cột enum khác của `phienkhamcap` (chưa thử được vì mỗi bệnh nhân seed chỉ có một hồ sơ đang mở).

### BE-20. Kê đơn luôn lỗi

`POST /prescriptions` (body `{"record_id":3,"prescription_status":"DANG_DIEU_TRI","items":[{"medicine_id":"BILASTIN20","dosage":"1 viên x 2 lần/ngày","duration":"4 tuần"}]}`) trả `1004`. Log:

```
ERROR: null value in column "ma_phien_kham" of relation "donthuoc" violates not-null constraint
```

- Bảng `donthuoc` bắt buộc `ma_phien_kham` (khoá ngoại `(ma_phien_kham, ma_ho_so)` sang `phienkham`), nhưng `CreatePrescriptionRequest` không có trường phiên khám nào.
- Cần chốt một trong hai: thêm `exam_id` vào request (FE sẽ gửi phiên khám đang mở), hoặc cho cột này null nếu đơn thuốc thuộc cả hồ sơ. Đến lúc đó D6g chỉ đọc được đơn có sẵn.

### BE-21. Tạo bệnh nhân và HIS cho bác sĩ

Màn "Bệnh nhân mới" (BS-22) của bác sĩ cần `POST` tạo bệnh nhân và tra mã HIS. BE chưa có (`POST /admin/patients` chỉ admin). Trong bản có BE, FE báo "Máy chủ chưa cho bác sĩ tạo bệnh nhân mới" (`src/doctor/api/patients.ts`: `createPatient`, `lookupHis`). Chặn: 3.2 (phần tạo bệnh nhân).

### BE-22. Thông báo khẩn cho bác sĩ

`GET /notifications` chỉ trả hộp thư phẳng (tiêu đề, nội dung, loại `appointment|lab_result|general`, đã đọc). Màn BS-50/BS-51 cần thêm mức khẩn (`urgent|review|info`), bệnh nhân, hồ sơ, hạn xử lý (đếm ngược) và API xem một thông báo. Khi chưa có, FE hiện mọi thông báo là "Thông tin" và chạm vào để đánh dấu đã đọc (`PUT /notifications/{id}/read`); chi tiết khẩn (BS-51) chỉ còn ở bản mock.

### BE-23. Lỗi 409 của template mất `error_key` và câu tiếng Việt

Thử trên BE local (2026-12-19), token admin:

- `POST /templates` với mã đã có (`MAN-KHAM-DAU-V1`) trả HTTP 409:

```
{ "code": "1005", "message": "Request conflicts with the current resource state" }
```

- `DELETE /templates/{id}` của template đã có hồ sơ cũng trả đúng câu đó.
- `ErrorCode` đã có `TEMPLATE_CODE_ALREADY_EXISTS` ("Mã mẫu phiếu đã tồn tại") và `TEMPLATE_IN_USE` ("Mẫu phiếu đã được dùng để tạo hồ sơ bệnh án"). Nhưng `GlobalExceptionHandler.handleAppException` gọi `BaseResponse.error(errorCode)` khi không có custom message, nên chỉ còn mã chung `1005` của `StandardResponseCode.CONFLICT`: không có `error_key`, không có `detail`.
- Cần BE: trả `error_key` (tên `ErrorCode`) và câu tiếng Việt của `ErrorCode` trong `detail` (hoặc `message`). Lỗi 409 nào dùng `AppException` không kèm câu riêng đều bị như vậy, không chỉ template.
- FE (6.10) tạm thời: tạo bị 409 thì báo "Mã này đã có template khác dùng." dưới ô mã; xoá bị 409 thì báo template đã có hồ sơ (`src/admin/api/backend/templates.ts`). Khi BE trả `error_key`, FE vẫn chạy vì đã kiểm tra cả `error_key`.

### BE-24. Tệp đính kèm không cho biết ai tải lên

Đọc code BE (2026-12-20, `AttachmentServiceImpl`):

- `POST /attachments` có lưu `accountId` của người gọi, nhưng `AttachmentResponse` không trả trường này.
- `DELETE /attachments/{id}` chỉ kiểm tra người gọi có quyền với hồ sơ (`checkRecordAccess`). Vì vậy bệnh nhân xoá được cả ảnh, kết quả xét nghiệm do bác sĩ tải lên hồ sơ của mình.
- Cần BE:
  - trả người tải lên trong `AttachmentResponse` (ví dụ `uploaded_by_account_id`, kèm vai trò hoặc tên);
  - bệnh nhân chỉ được xoá tệp do chính mình tải lên.
- FE (6.8) tạm thời: ảnh bệnh nhân gửi lưu với `purpose_category` = `Ảnh bệnh nhân gửi`, và chỉ ảnh có mục đích này mới hiện nút xoá (`src/patient/api/my-records.ts`). Đây chỉ là chặn ở giao diện: gọi thẳng API vẫn xoá được. Khi BE trả người tải lên, đổi `own` sang so với tài khoản đang đăng nhập.

### BE-25, BE-26, BE-27. Design có, bản BE cũ chưa có (đã xong)

Cập nhật tối 2026-12-21: BE mới đã có đủ ba mục, code đã nằm trong `backend/` và đã thử với app. Phần dưới giữ lại để tra cứu.

- BE-25: `MEDICAL_RECORDS_GET_PRE_VISIT_REPORT`, `MEDICAL_RECORDS_UPSERT_PRE_VISIT_REPORT`. Cần bảng `baocaotruoctaikham` và trạng thái phiên khám (BE-27).
- BE-26: `AAS7_SCORE_CREATE_DAILY_SCORE`, `AAS7_SCORE_UPDATE_DAILY_SCORE`, `AAS7_SCORE_LIST_PATIENT_SCORES`.
- BE-27:
  - `status` (`draft`, `completed`) trong body `POST`, `PUT /exams`, trong mọi response của phiên khám, và làm bộ lọc của `GET /exams`, `GET /patients/{id}/medical-records/history`;
  - `his_code` trong `POST /auth/register`.
- Ngoài ra design có `GET /files/attachments/{file_name}` và `GET /files/avatars/{file_name}` (link ký sẵn). FE chỉ mở `file_url` BE trả về nên không phải gọi.

### BE-28. Các điểm chưa khớp trong sheet API Design

FE làm đúng theo sheet, không chờ xác nhận (chốt 2026-12-20). Chỗ cột Input và phần ghi chú nói khác nhau thì FE gửi đủ trường bắt buộc, với giá trị mà ghi chú cho phép. Nhờ BE code theo cùng cách đó.

| API | Chưa khớp | FE đang làm |
|---|---|---|
| `AUTH_REGISTER_PATIENT` | `his_code` ghi bắt buộc, nhưng ghi chú và kịch bản thử không nhắc tới | bắt buộc nhập khi đăng ký, luôn gửi (7.9). Người chưa có mã HIS không tự đăng ký được |
| `AAS7_*` | tạo và sửa trả `aas_id`, `record_id`, `onset_at`; danh sách trả `aas7_score_id`, `chronic_record_id`, `onset_time` | map cả hai (7.7) |
| `UAS7_SCORE_UPDATE_DAILY_SCORE` | `medication_adherence_status`, `daily_status` ghi bắt buộc, nhưng ghi chú ghi "nếu có"; sheet không liệt kê giá trị | luôn gửi cả bốn trường: hai trường này gửi lại giá trị đã lưu. Ngày chưa có trạng thái dùng thuốc thì gửi `null`: **BE cần nhận `null`** |
| `TRIAGE_SUBMIT_RED_ALERT` | `confirmed_emergency_call`, `emergency_phone_number` ghi bắt buộc, nhưng ghi chú yêu cầu để trống khi không có nguy cơ hoặc chưa bấm gọi | luôn gửi cả hai; để `null` ở các trường hợp ghi chú yêu cầu để trống |
| `TRIAGE_UPDATE_EMERGENCY_CALL` | phiên không có nguy cơ: cột lỗi ghi 409, ghi chú và kịch bản thử ghi 400 | không phân biệt: app bỏ qua lỗi của lời gọi này |
| `STIM_TEST_RESULTS_BULK_CREATE`, `STIM_TEST_RESULT_UPDATE` | `other_trigger_name` ghi bắt buộc, kể cả khi không phải loại "Khác" | luôn gửi, chuỗi rỗng khi không có |
| `PRESCRIPTIONS_GET_PRESCRIPTIONS` | cả bốn bộ lọc ghi bắt buộc, nhưng kịch bản thử 2 chỉ gửi `record_id` | chỉ gửi `record_id` |
| `MEDICAL_RECORDS_DELETE_LESION_DETAIL`, `MEDICAL_RECORDS_UPDATE_LESION_DETAIL` | mỗi mã có hai đường dẫn | dùng `/lesion-details/{record_type}/{lesion_detail_id}` |
| `RBAC_UPDATE_ROLE`, `RBAC_UPDATE_PERMISSION`, `FORM_UPDATE_QUESTION`, `FORM_UPDATE_SECTION` | vài trường viết camelCase, trái quy ước "Đặt tên trường JSON: snake_case" ở sheet tổng quan và kịch bản thử của chính các API đó | gửi snake_case theo quy ước |
| Lỗi 400 | sheet ghi `data.errors[]`, BE trả `data.field_errors[]` | chưa dùng |
| Báo cáo trước tái khám | nhắc tới sheet "B.9 BÁO CÁO TRƯỚC TÁI KHÁM" không có trong workbook | theo cột Input |

### BE-29. Câu hỏi sau khi BE trả lời ngày 2026-12-21 (đóng)

Trả lời lấy từ code BE mới (nhánh `main`, commit `7455608`) và thử trên máy:

1. Template: có `CAP_TU_KHAI`; MAN không cần template → BE-30 mục 1.
2. Đường dẫn: đúng là `POST /medical_records` (gạch dưới).
3. Thông báo đẩy: BE chỉ lưu token, chưa có phần gửi → BE-30 mục 2.
4. Code BE mới: đã nhận và đã đưa vào `backend/`.
5. Danh sách hồ sơ của bệnh nhân: vẫn chưa có → BE-30 mục 4.
6. Chi tiết hồ sơ: vẫn trả phẳng → BE-30 mục 6.

### BE-30. Việc cần BE làm tiếp (2026-12-21)

Đã thử với commit `7455608` chạy trên máy. Xếp theo mức cần gấp:

1. **Tạo hồ sơ không cần template.** BE chốt (tối 2026-12-21): sẽ bỏ bắt buộc `template_id`, nên không cần template cho MAN. App gửi `CAP_TU_KHAI` với hồ sơ CAP, không gửi với MAN. Khi sửa nhờ BE để ý:
   - `FormRecordServiceImpl` đang gọi `templateRepository.findById(request.templateId())`: `null` sẽ thành lỗi 500, cần bỏ qua bước này khi không có template;
   - BE đang nhận cả `CAP_TU_KHAI` cho hồ sơ MAN; nên chặn;
   - sửa sheet `FORM_CREATE_RECORD`: `template_id` thành `[X]`.
2. **Gửi thông báo đẩy qua Firebase.** BE xác nhận chưa làm (2026-12-21); FE tạm dừng 7.18. `POST /notifications/token` chỉ lưu token. Cần: phần gửi FCM khi tạo thông báo, file `google-services.json` cho app Android, và tên package đã đăng ký. App đã code xong phần nhận (7.18).
3. **Nhận 3 bản vá** trong `backend-fixes.patch` (chạy `git apply backend-fixes.patch` ở gốc repo BE; đã thử áp được vào `7455608`). Đã chạy thử bản gốc trên DB trống, cả ba đều lỗi; có bản vá thì chạy đúng:
   - BE-20: `POST /prescriptions` **luôn lỗi**. Cột `donthuoc.ma_phien_kham` là `NOT NULL` (thêm ở cuối `V1__init.sql`) nhưng code không ghi. Bản vá gắn đơn vào phiên khám mới nhất của hồ sơ, không thêm trường nào vào API.
   - BE-11: `GET /uas7-scores/patient/{id}` trả 500 mỗi khi gửi `from_date` hoặc `to_date`.
   - BE-15: `PUT /roles/{id}/permissions` luôn lỗi do ép `Instant` sang `OffsetDateTime`.

   Kèm theo, `docker-compose.yml` cần `TZ: Asia/Ho_Chi_Minh` (BE-13).
4. **Danh sách hồ sơ của bệnh nhân (BE-4).** BE đã nhận làm (2026-12-21): mở `GET /medical-records` cho bệnh nhân, chỉ trả hồ sơ của chính họ. Nhờ BE:
   - trả cả hồ sơ `pending` chưa có phiên khám;
   - bệnh nhân không gửi `patient_id`, BE lấy từ token; gửi id của người khác thì trả 1003;
   - thêm role `PATIENT` vào dòng `MEDICAL_RECORDS_LIST_MEDICAL_RECORDS` trong sheet.
5. **`his_code` khi đăng ký** đang được nhận nhưng không lưu (BE ghi chú là chưa có API của bệnh viện để kiểm tra). Sheet ghi trường này bắt buộc nên app vẫn bắt nhập. Nhờ BE lưu lại ở trạng thái chưa xác minh, hoặc sửa sheet thành không bắt buộc.
6. **Chi tiết hồ sơ:** sheet để các trường chung trong `record`, BE trả phẳng (`@JsonUnwrapped`). App đọc được cả hai.
7. Các mục cũ thử lại vẫn còn: BE-6, BE-7, BE-10, BE-12, BE-14, BE-16 (mục 1), BE-24.
