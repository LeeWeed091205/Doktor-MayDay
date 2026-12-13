# Đối chiếu mã lỗi giữa đặc tả API và bảng mã lỗi tổng hợp

## Phạm vi

- Nguồn: `D:\Downloads\API Design - IT4788.xlsx`.
- Đối chiếu cột **Mã lỗi & HTTP** của sheet **ĐẶC TẢ API** với các bản ghi mã số trong sheet **MÃ LỖI TỔNG HỢP**.
- Bỏ qua mã thành công `1000`, `1001` khi xác định mã lỗi chưa được khai báo. Khác biệt câu chữ nhưng cùng ý nghĩa thành công không được xem là xung đột.
- Kết quả: đặc tả API sử dụng 68 mã 4 chữ số; bảng tổng hợp có 55 mã. Có 26 mã API chưa được tổng hợp và 13 mã tổng hợp không được API hiện có tham chiếu.

## 1. Xung đột trực tiếp về ý nghĩa/mã

| Mã | ĐẶC TẢ API | MÃ LỖI TỔNG HỢP | Nhận xét |
|---|---|---|---|
| `2001` | Missing required parameter | Invalid parameter value | Xung đột trực tiếp và xuất hiện rộng. Bảng tổng hợp lại gán thiếu tham số cho `2000`; nhiều API dùng `2001` cho thiếu tham số. |
| `2003` | Invalid parameter value | Không có mã `2003` | Nhiều API dùng `2003` cho giá trị không hợp lệ, trong khi bảng tổng hợp gán ý nghĩa này cho `2001`. |
| `2002` | Invalid parameter type | Không có mã `2002` | API dùng cho sai kiểu dữ liệu; thiếu định nghĩa tương ứng trong bảng tổng hợp. |
| `2004` | Invalid phone number format | Không có mã `2004` | Được dùng trong `PROFILE_PERSON_PUT`, `PROFILE_PATIENT_PUT`, `ADMIN_CREATE_PERSON`, `ADMIN_CREATE_PATIENT`; chưa có trong bảng tổng hợp. |
| `3001` | Invalid Token / Token invalid | Không có `3001`; `3000` là Token invalid or expired | API dùng `3001` cho token không hợp lệ; bảng tổng hợp gộp token không hợp lệ/hết hạn vào `3000`. |
| `3002` | Token Expired | User not authenticated | Cùng mã nhưng ý nghĩa khác. |
| `3003` | User not authenticated | User account not found | Cùng mã nhưng ý nghĩa khác. |
| `3007` | User account not found / User not found | Không có `3007`; `3003` được định nghĩa là User account not found | Cùng ý nghĩa tài khoản không tồn tại nhưng API và bảng tổng hợp dùng mã khác. Một số API còn dùng `3007` cho `patient_id` không tìm thấy. |
| `3008` | Password incorrect | Không có `3008`; `3004` là Password incorrect | Cùng ý nghĩa nhưng mã khác. API dùng trong `AUTH_LOGIN` và `AUTH_CHANGE_PASSWORD`. |
| `8005` | `PRESCRIPTIONS_CREATE_PRESCRIPTIONS`, `PRESCRIPTIONS_UPDATE_PRESCRIPTION`: `ma_thuoc` không tồn tại trong danh mục thuốc | Lab result field does not match exam type (CAP/MAN) | Mã bị dùng cho hai lỗi nghiệp vụ khác nhau. |
| `7009` | Episode has child locations/photos; Location has child photos | Không có `7009` | API dùng cùng mã cho hai điều kiện xóa khác nhau; cần khai báo mã hoặc quy ước chung rõ ràng. |

## 2. Mã lỗi API chưa có trong bảng tổng hợp

Các mã sau được khai báo trong cột mã lỗi của API nhưng không có bản ghi tương ứng trong bảng **MÃ LỖI TỔNG HỢP**. Danh sách API bên dưới là các nơi sử dụng mã đó.

| Mã | Ý nghĩa trong đặc tả | API sử dụng |
|---|---|---|
| `2002` | Invalid parameter type | `PROFILE_PERSON_PUT`, `PROFILE_PATIENT_PUT`, `PROFILE_EMPLOYEE_PUT`, `ADMIN_CREATE_PERSON`, `ADMIN_CREATE_USER`, `ADMIN_ASSIGN_USER_ROLE`, `ADMIN_CREATE_PATIENT`, `ADMIN_CREATE_STAFF`, `TEST_TYPE_CREATE`, `TEST_TYPE_GET`, `TEST_TYPE_UPDATE`, `TEST_TYPE_DELETE`, `STIM_TEST_SESSION_UPSERT`, `STIM_TEST_SESSION_GET`, `STIM_TEST_RESULTS_BULK_CREATE`, `STIM_TEST_RESULT_UPDATE`, `STIM_TEST_RESULT_DELETE`, `WHEAL_UPDATE`, `WHEAL_DELETE` |
| `2003` | Invalid parameter value | `AUTH_LOGIN`, `AUTH_FORGOT_PASSWORD`, `AUTH_RESET_PASSWORD`, `AUTH_CHANGE_PASSWORD`, `PROFILE_PERSON_PUT`, `PROFILE_PATIENT_PUT`, `PROFILE_EMPLOYEE_PUT`, `ADMIN_CREATE_PERSON`, `ADMIN_LIST_PERSONS`, `ADMIN_UPDATE_PERSON`, `ADMIN_CREATE_USER`, `ADMIN_UPDATE_USER`, `ADMIN_CREATE_PATIENT`, `ADMIN_LIST_PATIENTS`, `ADMIN_UPDATE_PATIENT`, `ADMIN_LIST_STAFF`, `RBAC_CREATE_ROLE`, `RBAC_UPDATE_ROLE`, `RBAC_UPDATE_PERMISSION`, `MEDICAL_RECORDS_CREATE_MEDICAL_RECORD`, `MEDICAL_RECORDS_UPDATE_MEDICAL_RECORD`, `MEDICAL_RECORDS_UPSERT_ACUTE_DIAGNOSIS`, `MEDICAL_RECORDS_UPSERT_CHRONIC_DIAGNOSIS`, `MEDICAL_RECORDS_UPSERT_SELF_HISTORY`, `MEDICAL_RECORDS_UPSERT_ALLERGY_CONTEXT`, `MEDICAL_RECORDS_UPSERT_PREVIOUS_EPISODES`, `MEDICAL_RECORDS_UPSERT_INFECTION_STATUS`, `MEDICAL_RECORDS_CREATE_EXAM`, `MEDICAL_RECORDS_UPDATE_EXAM`, `MEDICAL_RECORDS_UPSERT_ACUTE_EXAM_FINDINGS`, `MEDICAL_RECORDS_UPSERT_CHRONIC_EXAM_FINDINGS`, `MEDICAL_RECORDS_ADD_VITAL_SIGNS`, `MEDICAL_RECORDS_ADD_LESION_DETAILS_BULK`, `MEDICAL_RECORDS_UPDATE_LESION_DETAIL`, `MEDICAL_RECORDS_DELETE_LESION_DETAIL`, `UAS7_SCORE_CREATE_DAILY_SCORE`, `UAS7_SCORE_UPDATE_DAILY_SCORE`, `UAS7_SCORE_CREATE_CYCLE`, `UAS7_SCORE_UPDATE_CYCLE_STATUS`, `AAS7_SCORE_CREATE_DAILY_SCORE`, `AAS7_SCORE_UPDATE_DAILY_SCORE`, `AAS7_SCORE_LIST_PATIENT_SCORES`, `ACTIVITY_ASSESSMENT_UPSERT`, `PROMS_UPSERT`, `PRESCRIPTIONS_CREATE_PRESCRIPTIONS`, `PRESCRIPTIONS_UPDATE_PRESCRIPTION`, `PRESCRIPTIONS_UPSERT_STOP_MEDICATION`, `LAB_UPSERT_LAB_RESULTS`, `LESION_CREATE_LESION_EPISODE`, `LESION_EDIT_LESION_EPISODE`, `TEST_TYPE_CREATE`, `TEST_TYPE_UPDATE`, `STIM_TEST_SESSION_UPSERT`, `STIM_TEST_RESULTS_BULK_CREATE`, `STIM_TEST_RESULT_UPDATE`, `MEDICINE_CREATE`, `MEDICINE_LIST`, `MEDICINE_UPDATE`, `WHEAL_CREATE`, `WHEAL_UPDATE` |
| `2004` | Invalid phone number format | `PROFILE_PERSON_PUT`, `PROFILE_PATIENT_PUT`, `ADMIN_CREATE_PERSON`, `ADMIN_CREATE_PATIENT` |
| `3001` | Invalid Token / Token invalid | `AUTH_LOGOUT`, `PROFILE_PERSON_GET`, `PROFILE_PERSON_PUT`, `PROFILE_PATIENT_GET`, `PROFILE_PATIENT_PUT`, `PROFILE_EMPLOYEE_GET`, `PROFILE_EMPLOYEE_PUT`, `ADMIN_CREATE_PERSON`, `ADMIN_CREATE_USER`, `ADMIN_UPDATE_USER`, `ADMIN_ASSIGN_USER_ROLE`, `ADMIN_CREATE_PATIENT`, `ADMIN_CREATE_STAFF`, `TEST_TYPE_CREATE`, `TEST_TYPE_LIST`, `TEST_TYPE_GET`, `TEST_TYPE_UPDATE`, `TEST_TYPE_DELETE`, `STIM_TEST_SESSION_UPSERT`, `STIM_TEST_SESSION_GET`, `STIM_TEST_RESULTS_BULK_CREATE`, `STIM_TEST_RESULT_UPDATE`, `STIM_TEST_RESULT_DELETE`, `MEDICINE_CREATE`, `MEDICINE_LIST`, `MEDICINE_GET`, `MEDICINE_UPDATE`, `MEDICINE_DELETE`, `WHEAL_CREATE`, `WHEAL_LIST`, `WHEAL_UPDATE`, `WHEAL_DELETE` |
| `3007` | User account not found / User not found | `AUTH_LOGIN`, `PROFILE_PERSON_GET`, `PROFILE_PERSON_PUT`, `ADMIN_GET_USER`, `ADMIN_UPDATE_USER`, `ADMIN_DELETE_USER`, `ADMIN_ASSIGN_USER_ROLE`, `MEDICAL_RECORDS_CREATE_MEDICAL_RECORD`, `MEDICAL_RECORDS_GET_PATIENT_RECORD_HISTORY`, `UAS7_SCORE_LIST_PATIENT_SCORES`, `UAS7_SCORE_CREATE_CYCLE`, `UAS7_SCORE_LIST_CYCLES` |
| `3008` | Password incorrect | `AUTH_LOGIN`, `AUTH_CHANGE_PASSWORD` |
| `3016` | Role not found | `ADMIN_CREATE_USER`, `ADMIN_ASSIGN_USER_ROLE`, `RBAC_GET_ROLE_DETAIL`, `RBAC_UPDATE_ROLE`, `RBAC_DELETE_ROLE` |
| `3017` | Permission not found | `RBAC_GET_PERMISSION_DETAIL`, `RBAC_UPDATE_PERMISSION` |
| `3019` | Clinic not found | `TOPOLOGY_CREATE_CLINIC`, `TOPOLOGY_LIST_CLINICS`, `TOPOLOGY_GET_CLINIC`, `TOPOLOGY_UPDATE_CLINIC`, `TOPOLOGY_DELETE_CLINIC` |
| `3020` | Branch not found | `ADMIN_CREATE_STAFF`, `ADMIN_UPDATE_STAFF`, `TOPOLOGY_CREATE_CLINIC`, `TOPOLOGY_LIST_CLINICS`, `TOPOLOGY_GET_CLINIC`, `TOPOLOGY_UPDATE_CLINIC`, `TOPOLOGY_DELETE_CLINIC` |
| `3021` | Password reset token invalid or expired | `AUTH_RESET_PASSWORD` |
| `3022` | Test type not found | `TEST_TYPE_GET`, `TEST_TYPE_UPDATE`, `TEST_TYPE_DELETE` |
| `3023` | Test type name already exists | `TEST_TYPE_CREATE`, `TEST_TYPE_UPDATE` |
| `4009` | Duplicate exam sequence | `MEDICAL_RECORDS_CREATE_EXAM` |
| `5005` | UAS7 cycle not found | `UAS7_SCORE_GET_CYCLE`, `UAS7_SCORE_UPDATE_CYCLE_STATUS` |
| `5006` | Overlapping active UAS7 cycle exists | `UAS7_SCORE_CREATE_CYCLE` |
| `5007` | Invalid UAS7 cycle status transition | `UAS7_SCORE_UPDATE_CYCLE_STATUS` |
| `5008` | Exam / exam session not found | `MEDICAL_RECORDS_GET_EXAM_DETAILS`, `MEDICAL_RECORDS_UPDATE_EXAM`, `MEDICAL_RECORDS_UPSERT_ACUTE_EXAM_FINDINGS`, `MEDICAL_RECORDS_UPSERT_CHRONIC_EXAM_FINDINGS`, `MEDICAL_RECORDS_ADD_VITAL_SIGNS`, `MEDICAL_RECORDS_GET_LIST_VITAL_SIGNS`, `MEDICAL_RECORDS_ADD_LESION_DETAILS_BULK`, `MEDICAL_RECORDS_GET_LIST_LESION_DETAILS`, `ACTIVITY_ASSESSMENT_UPSERT`, `ACTIVITY_ASSESSMENT_GET`, `PROMS_UPSERT`, `PROMS_GET`, `PRESCRIPTIONS_CREATE_PRESCRIPTIONS`, `LAB_UPSERT_LAB_RESULTS` |
| `5009` | Activity assessment not found | `ACTIVITY_ASSESSMENT_GET` |
| `5010` | PROMs result not found | `PROMS_GET` |
| `6007` | Attachment is in use (referenced by a lesion photo) | `MEDIA_DELETE_ATTACHMENT` |
| `7002` | Lesion location not found | `LESION_EDIT_LESION_LOCATION`, `LESION_DELETE_LESION_LOCATION`, `LESION_CREATE_LESION_PHOTO`, `LESION_GET_LESION_PHOTOS` |
| `7003` | Lesion photo not found | `LESION_EDIT_LESION_PHOTO`, `LESION_DELETE_LESION_PHOTO` |
| `7008` | Photo must link to an episode or a location | `LESION_CREATE_LESION_PHOTO` |
| `7009` | Episode has child locations/photos; Location has child photos | `LESION_DELETE_LESION_EPISODE`, `LESION_DELETE_LESION_LOCATION` |
| `8103` | Lab result field does not match exam type (CAP/MAN) | `LAB_UPSERT_LAB_RESULTS` |

## 3. Mã có trong bảng tổng hợp nhưng API hiện tại không tham chiếu

Đây là chênh lệch về độ bao phủ, chưa đủ căn cứ để kết luận từng mã đều sai. Tuy nhiên cần xác nhận mã nào là quy định dự phòng, mã nào bị API bỏ sót hoặc đã lỗi thời.

| Mã | Ý nghĩa trong bảng tổng hợp | Nhận xét |
|---|---|---|
| `2000` | Missing required parameter | API thường dùng `2001` cho cùng lỗi; xem xung đột trực tiếp ở trên. |
| `3000` | Token invalid or expired | API tách thành `3001` và `3002`; cần chốt quy ước. |
| `3004` | Password incorrect | API dùng `3008` cho cùng lỗi. |
| `4002`–`4005` | Active record required; record completed; doctor assigned; answer/template invalid | Không được mã lỗi trong các API hiện tại tham chiếu. |
| `6006` | Image already mapped to answer | Không được API hiện tại tham chiếu. |
| `8002` | Medicine name is required | Không được API hiện tại tham chiếu; đối chiếu với `2001`/`8001` nếu đây là lỗi cần trả về. |
| `8101`, `8102` | Lab tests list empty; test name required | Không được API hiện tại tham chiếu; API LAB hiện khai báo `8103`–`8105`. |
| `9101`, `9102` | FCM token required; notification not found | Không được API trong sheet **ĐẶC TẢ API** tham chiếu. |

## 4. Xung đột HTTP status / mã phản hồi

- `RBAC_CREATE_ROLE` khai báo `409: Duplicate role_name`. Đây là mã 3 chữ số giống HTTP status, không phải mã phản hồi 4 chữ số theo cấu trúc bảng tổng hợp.
- Các API `MEDICINE_CREATE`, `MEDICINE_DELETE`, `WHEAL_CREATE`, `WHEAL_UPDATE`, `WHEAL_DELETE` ghi rõ chưa có mã nghiệp vụ trong bảng tổng hợp cho trường hợp trùng, không tìm thấy hoặc đang được tham chiếu dù có HTTP `404`/`409`.
- `RBAC_UPDATE_ROLE` và `RBAC_DELETE_ROLE` khai báo HTTP `409` nhưng danh sách mã chỉ có `3016: Role not found`; chưa có mã/ý nghĩa cho trường hợp role đang được sử dụng hoặc không thể xóa.
- Cả năm API `TOPOLOGY_*_CLINIC` (Create/List/Get/Update/Delete) đều liệt kê HTTP `200/201`, `409` và mã thành công `1000` lẫn `1001`. `201 Created`/`1001 Created successfully` không phù hợp rõ ràng với List/Get/Update/Delete; đồng thời lý do `409` không được ánh xạ bằng mã nghiệp vụ riêng trong danh sách mã của các API này.

## 5. Bất thường cấu trúc workbook

Trong sheet **MÃ LỖI TỔNG HỢP**, sau bảng mã kết thúc ở dòng 59, các dòng 89–93 lại chứa tiêu đề phần và bốn định nghĩa API thông báo (`NOTIFICATIONS_SET_DEVTOKEN`, `NOTIFICATIONS_GET_NOTIFICATION`, `NOTIFICATION_SET_READ_NOTIFICATION`, `NOTIFICATION_DELETE_NOTIFICATION`) thay vì bản ghi mã lỗi. Các API này không xuất hiện trong sheet **ĐẶC TẢ API** được đối chiếu. Cần chuyển nội dung về đúng sheet/phần và bổ sung cột mã lỗi/API tương ứng nếu chúng vẫn thuộc phạm vi.

## Kết luận

Trước khi xem bảng mã là nguồn chuẩn, cần thống nhất tối thiểu các dải `2000`–`2004`, `3000`–`3008`, xử lý xung đột `8005`, bổ sung/chuẩn hóa 26 mã API còn thiếu trong bảng tổng hợp, và xác nhận 13 mã tổng hợp chưa được API tham chiếu. Các lỗi `409` cần được gắn với mã nghiệp vụ chuẩn thay vì dùng trực tiếp HTTP status hoặc chỉ ghi status mà không nêu mã/ý nghĩa lỗi.

---

# Bổ sung: xung đột giữa các cột trong đặc tả API

## Phạm vi rà soát bổ sung

Đã đối chiếu 131 API trong sheet **ĐẶC TẢ API** theo từng dòng giữa các cột Endpoint, Method, Spring Boot Controller Mapping, Input, Output, Security, Mã lỗi & HTTP, DB Logic và Kịch bản kiểm thử. Những điểm dưới đây phân biệt:

- **Mâu thuẫn xác định**: hai cột cùng mô tả một hợp đồng nhưng ghi giá trị khác nhau.
- **Chưa đồng bộ/cần xác nhận**: một cột thiếu chi tiết hoặc khác quy ước; workbook chưa đủ căn cứ để kết luận chủ ý thiết kế.

## 6. Endpoint, method và Controller Mapping

| Mức | API | Xung đột |
|---|---|---|
| Mâu thuẫn xác định | `RBAC_ASSIGN_ROLE_PERMISSIONS` | Cột Method là `PUT`, nhưng Controller Mapping dùng `@PostMapping` cho cùng endpoint `/api/v1/roles/{role_id}/permissions`. |
| Mâu thuẫn xác định | `STIM_TEST_SESSION_UPSERT`, `STIM_TEST_SESSION_GET` | Endpoint công bố là `/api/v1/stimulation-test-session`; Controller Mapping và DB Logic lại dùng `/api/v1/medical-records/{record_id}/exams/{exam_id}/stimulation-test-session`. Input cũng yêu cầu `record_id` và `exam_id`, nên Endpoint công bố không thể truyền đủ định danh như các cột còn lại mô tả. |
| Mâu thuẫn xác định | `STIM_TEST_RESULTS_BULK_CREATE` | Endpoint công bố `/api/v1/stimulation-test-session/{id}/results` khác Controller Mapping/DB Logic `/api/v1/medical-records/{record_id}/exams/{exam_id}/stimulation-test-session/results`; Input yêu cầu cả `record_id` và `exam_id`, không phải một `{id}`. |
| Chưa đồng bộ | `STIM_TEST_RESULT_UPDATE`, `STIM_TEST_RESULT_DELETE` | Endpoint dùng placeholder `{id}`, còn Controller Mapping dùng `{stimulation_test_result_id}`. Hình dạng URL tương đương về runtime, nhưng tên định danh trong hợp đồng không thống nhất. |

## 7. Input, Controller Mapping và DB Logic

### 7.1. Query parameters không khớp chữ ký controller

Ở các API sau, Input khai báo query parameters nhưng Controller Mapping không khai báo chúng hoặc khai báo tên/ý nghĩa khác. DB Logic thường vẫn yêu cầu lọc/phân trang theo các giá trị này:

| API | Input/DB Logic | Controller Mapping |
|---|---|---|
| `ADMIN_LIST_PERSONS` | Có `keyword`, `page`, `page_size` | Không thể hiện các query parameters |
| `ADMIN_LIST_USERS` | Có `keyword`, `role_id`, `is_active`, `page`, `page_size`; DB Logic nói áp dụng các bộ lọc này | Chỉ có `page` và `limit`; thiếu `keyword`, `role_id`, `is_active`; `limit` không trùng tên `page_size` |
| `ADMIN_LIST_PATIENTS` | Có `keyword`, `occupation`, `page`, `page_size` | Không thể hiện các query parameters |
| `ADMIN_LIST_STAFF` | Có `branch_id`, `keyword`, `page`, `page_size` | Không thể hiện các query parameters |
| `RBAC_LIST_ROLES` | Có `keyword`, `page`, `page_size` | Không thể hiện các query parameters |
| `RBAC_LIST_PERMISSIONS` | Có `keyword`, `permission_group`, `page`, `page_size` | Không thể hiện các query parameters |
| `TOPOLOGY_LIST_BRANCHES` | Có `keyword`, `is_active`, `page`, `page_size` | Không thể hiện các query parameters |
| `MEDICAL_RECORDS_GET_LIST_EXAMS` | Có `page`, `page_size` | Mapping chỉ thể hiện `record_id` |
| `UAS7_SCORE_LIST_PATIENT_SCORES` | Có `from_date`, `to_date` | Mapping nhận `cycle_id`, không có trong Input |
| `AAS7_SCORE_LIST_PATIENT_SCORES` | Input dùng `from_date`, `to_date` | Mapping dùng tên tham số Java `fromDate`, `toDate`; nếu không có tên bind tường minh thì query theo tên snake_case có thể không bind |
| `PRESCRIPTIONS_GET_STOP_MEDICATION` | Input gọi query là `prescription_id` | Mapping dùng `don_thuoc_id`; cần xác nhận tên query public và quy ước bind |
| `LESION_GET_MY_LESION_EPISODES` | Input gọi query là `chronic_record_id` | Mapping dùng `ho_so_man_id`; cần xác nhận tên query public và quy ước bind |

### 7.2. Input/Output không khớp kiểu trả về trong Controller Mapping

| API | Xung đột |
|---|---|
| `RBAC_ASSIGN_ROLE_PERMISSIONS` | Output khai báo `data` gồm `role_id`, `permission_ids`, `assigned_at`, nhưng Controller Mapping trả `BaseResponse<Void>`. Chữ ký này không thể biểu diễn payload đã mô tả. |
| `RBAC_LIST_ROLE_PERMISSIONS` | Output mô tả object có `role_id` và mảng `permissions`; Controller Mapping trả `BaseResponse<List<PermissionResponse>>` (mảng trực tiếp), thiếu lớp object bao ngoài theo schema. |
| `RBAC_LIST_ROLES` | Mapping trả `Page<RoleResponse>`, trong khi Output mô tả pagination envelope tùy chỉnh (`items`, `page`, `page_size`, `total_items`, `total_pages`). Cần xác định DTO/adapter để bảo đảm JSON thực tế có đúng shape. |
| `RBAC_LIST_PERMISSIONS` | Mapping trả `List<PermissionResponse>`, còn Output mô tả object phân trang có `items` và metadata; kiểu trả về hiện tại không thể hiện wrapper đó. |
| `ADMIN_LIST_USERS` | Mapping trả `Page<UserResponse>`, còn Output mô tả envelope `items`/metadata; đồng thời chữ ký hiện tại không nhận đủ filter và `page_size` như Input. |
| `ADMIN_DELETE_USER` | Mapping trả `BaseResponse<Void>`, nhưng Output có trường `user_id` trong data. Cần xác nhận đây là dữ liệu trả về hay cần bỏ khỏi schema. |

## 8. Phân quyền và xác thực

| Mức | API/nhóm | Xung đột hoặc điểm cần xác nhận |
|---|---|---|
| Cần xác nhận | `TOPOLOGY_LIST_BRANCHES`, `TOPOLOGY_GET_BRANCH` so với các API topology còn lại | List/Get chi nhánh chỉ yêu cầu Bearer Token, trong khi Create/Update/Delete chi nhánh và toàn bộ API phòng khám yêu cầu Admin. Có thể là chủ ý cho phép người dùng đã đăng nhập đọc danh mục, nhưng chính sách đọc chi nhánh và phòng khám hiện không nhất quán trong cùng phân hệ. |
| Chưa thể hiện trong Mapping | `RBAC_LIST_ROLE_PERMISSIONS` | Cột Security yêu cầu Admin; Controller Mapping không có `@PreAuthorize` hiển thị, trong khi API gán quyền cùng phân hệ có annotation Admin. Cần xác nhận quyền được thực thi ở lớp/global config hay annotation bị thiếu trong hợp đồng. |
| Thiếu ca kiểm thử tương ứng | `RBAC_LIST_ROLE_PERMISSIONS` | Kịch bản kiểm thử chỉ nêu dữ liệu thành công, danh sách rỗng và role không tồn tại; không kiểm tra người dùng không phải Admin dù Security yêu cầu Admin. |

Các điểm trên là bất nhất/thiếu bằng chứng giữa các cột; chỉ workbook không đủ để kết luận rằng cấu hình runtime thực tế đang cho phép truy cập sai quyền.

## 9. Mã lỗi, HTTP status, DB Logic và Kịch bản kiểm thử

| API | Mâu thuẫn giữa các cột |
|---|---|
| `PROFILE_EMPLOYEE_PUT` | Mã lỗi mô tả `branch_id` không tồn tại bằng `2003`; DB Logic/test lại dùng `3020: Branch not found`. `3020` cũng đang thiếu trong bảng tổng hợp. |
| `ADMIN_LIST_USERS` | Test yêu cầu `400`/`2003` khi `page/page_size` ngoài giới hạn; cột Mã lỗi & HTTP chỉ liệt kê `200 OK` và `403`, chỉ có mã `1000` và `3102`. |
| `RBAC_ASSIGN_ROLE_PERMISSIONS` | DB Logic kiểm tra role và toàn bộ permission tồn tại; test kỳ vọng `404` khi ID không tồn tại. Cột Mã lỗi & HTTP chỉ liệt kê `200` và `400`, không có `404` hay mã `Role not found`/`Permission not found` cho thao tác này. |
| `RBAC_LIST_ROLE_PERMISSIONS` | DB Logic và test nêu role không tồn tại trả `404`, mã `3016`; cột Mã lỗi & HTTP chỉ định nghĩa `1000`, dù có liệt kê HTTP `404`. |
| `TOPOLOGY_CREATE_BRANCH` | Test kỳ vọng `400`, mã `2001` khi thiếu `branch_name`/`address`; cột Mã lỗi & HTTP chỉ khai báo `201` và `1001`. |
| `TOPOLOGY_UPDATE_BRANCH` | Test kỳ vọng `400`/`2001` khi không có field cập nhật và `404`/`3020` khi không có branch; DB Logic cũng ghi `3020`. Cột Mã lỗi & HTTP chỉ khai báo `200`/`1000`. |
| `TOPOLOGY_GET_BRANCH` | DB/test kỳ vọng `404`/`3020`; cột Mã lỗi & HTTP khai báo HTTP `404` nhưng chỉ có mã `1000`, không có `3020`. |
| `TOPOLOGY_DELETE_BRANCH` | DB Logic quy định FK `ON DELETE RESTRICT` phải trả `409`; test cũng yêu cầu `409` khi còn Nhân viên/Phòng khám tham chiếu. Cột Mã lỗi & HTTP không liệt kê `409` hoặc mã lỗi tương ứng. |
| `MEDICAL_RECORDS_GET_EXAM_DETAILS` | Test yêu cầu `401` và mã `3001` khi không gửi Bearer Token; cột Mã lỗi & HTTP chỉ liệt kê `200`, `403`, `404` và không khai báo `3001`. Cần phân biệt thiếu xác thực (`3003`) với token sai (`3001`) theo quy ước chung. |

### Nhóm topology clinic

`TOPOLOGY_CREATE_CLINIC`, `TOPOLOGY_LIST_CLINICS`, `TOPOLOGY_GET_CLINIC`, `TOPOLOGY_UPDATE_CLINIC`, `TOPOLOGY_DELETE_CLINIC` đều ghi dải status `200/201`, `400`, `404`, `409` và mã thành công `1000` cùng `1001`. Trong nhóm này:

- Chỉ Create có thể hợp lý trả `201`/`1001`; List/Get/Update/Delete không nên đồng thời được mô tả là tạo mới nếu không có hành vi đặc biệt.
- Test `TOPOLOGY_GET_CLINIC` chỉ mô tả `200` hoặc `404`, trong khi error column ghi cả `201`, `400`, `409` và `1001`.
- Nhiều lỗi như `Clinic not found`/`Branch not found` được liệt kê, nhưng không phải thao tác nào cũng có ngữ cảnh DB Logic tương ứng; cần tách lỗi theo từng endpoint thay vì sao chép chung một danh sách.

## 10. Nhận xét theo cột

- **Endpoint/Method:** có mâu thuẫn trực tiếp ở `RBAC_ASSIGN_ROLE_PERMISSIONS`; ba endpoint CIndU không đồng bộ giữa endpoint công bố với mapping/DB logic.
- **Input:** nhiều API danh sách chưa đồng bộ query parameters với chữ ký Controller Mapping; danh sách cụ thể ở mục 7.1.
- **Output:** các API RBAC và `ADMIN_LIST_USERS` có khác biệt giữa wrapper/kiểu trả về trong Mapping với schema JSON; một số API trả `Void` nhưng Output vẫn mô tả data.
- **Phân quyền:** có khác biệt chính sách đọc trong topology và thiếu annotation/kiểm thử thể hiện quyền Admin cho `RBAC_LIST_ROLE_PERMISSIONS`; cần xác nhận cấu hình ngoài đoạn mapping.
- **Mã lỗi:** các mâu thuẫn mã đã liệt kê ở phần trước; bổ sung các khác biệt giữa mã lỗi, status, DB Logic và test cụ thể ở mục 9.
- **DB Logic:** logic FK của `TOPOLOGY_DELETE_BRANCH` yêu cầu `409` nhưng error column không khai báo; DB Logic CIndU dùng route có `record_id`/`exam_id` mà endpoint công bố bỏ các ID này; DB Logic list users dựa trên filter mà chữ ký mapping không nhận đủ.
- **Kiểm thử:** một số test xác nhận hợp đồng mà API error column không khai báo, đáng chú ý `PROFILE_EMPLOYEE_PUT`, các API topology, RBAC permissions và `MEDICAL_RECORDS_GET_EXAM_DETAILS`. Một số policy Security (đặc biệt RBAC role-permissions) chưa có ca kiểm tra từ chối quyền.

## Kết luận bổ sung

Ngoài lệch bảng mã tổng hợp, workbook còn có các bất nhất hợp đồng trực tiếp giữa cột API và Controller Mapping (RBAC assignment, CIndU), query parameters không được mapping nhận, response DTO không khớp schema, và test/DB Logic kỳ vọng mã hoặc HTTP status mà error column không công bố. Nên chuẩn hóa hợp đồng theo từng API ID trước khi dùng workbook làm nguồn sinh controller, DTO hoặc test; các khác biệt chỉ về quyền đọc cần được chủ sở hữu nghiệp vụ xác nhận thay vì tự suy đoán.
