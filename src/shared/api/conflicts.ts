// Which conflict (code 1005, HTTP 409) an endpoint answers, from the column "Mã lỗi & HTTP" of the API design (20/12/2026).
// The backend sends only `code` and `message`, not the name of the error, and 40 errors share the code 1005. Most endpoints can
// answer just one of them, so there the method and path tell which one it is; `call()` in typed.ts then fills
// `ApiError.errorKey` in. An endpoint that can answer several (creating a UAS7 score, signing up, editing a template, sending a
// pre-visit report) is not listed: its caller has to tell them apart by what it knows.

/** "METHOD /path", with "{}" for a path parameter -> the only conflict the endpoint can answer. */
const ONLY_CONFLICT: Record<string, string> = {
  'POST /aas7-scores': 'AAS7_RECORD_ALREADY_EXISTS_TODAY',
  'POST /admin/patients': 'PERSON_ALREADY_REGISTERED_AS_PATIENT',
  'POST /admin/staff': 'PERSON_ALREADY_REGISTERED_AS_EMPLOYEE',
  'POST /admin/users': 'PERSON_ALREADY_HAS_USER_ACCOUNT',
  'POST /answer-images': 'ANSWER_IMAGE_ALREADY_EXISTS',
  'DELETE /attachments/{}': 'ATTACHMENT_IN_USE',
  'DELETE /branches/{}': 'BRANCH_HAS_DEPENDENCIES',
  'POST /branches/{}/clinics': 'CLINIC_NAME_ALREADY_EXISTS',
  'PUT /clinics/{}': 'CLINIC_NAME_ALREADY_EXISTS',
  'DELETE /clinics/{}': 'CLINIC_HAS_EXAM_SESSIONS',
  'POST /exams': 'DUPLICATE_EXAM_SEQUENCE',
  'DELETE /lesion-episodes/{}': 'EPISODE_HAS_CHILD_DATA',
  'DELETE /lesion-locations/{}': 'EPISODE_HAS_CHILD_DATA',
  'DELETE /medical-records/{}': 'MEDICAL_RECORD_HAS_CHILD_DATA',
  'POST /medicines': 'RESOURCE_CONFLICT',
  'DELETE /medicines/{}': 'RESOURCE_CONFLICT',
  'POST /patients/{}/medical-records': 'PATIENT_ALREADY_HAS_ACTIVE_RECORD',
  'POST /patients/{}/uas7-cycles': 'UAS7_OVERLAPPING_CYCLE',
  'POST /roles': 'ROLE_ALREADY_EXISTS',
  'PUT /roles/{}': 'ROLE_ALREADY_EXISTS',
  'DELETE /roles/{}': 'ROLE_IN_USE',
  'POST /templates': 'TEMPLATE_CODE_ALREADY_EXISTS',
  'DELETE /templates/{}': 'TEMPLATE_IN_USE',
  'POST /test-types': 'TEST_TYPE_ALREADY_EXISTS',
  'DELETE /test-types/{}': 'TEST_TYPE_IN_USE',
  'POST /triage/red-alert': 'RED_ALERT_ALREADY_ATTACHED',
  'POST /triage/red-alert/{}/attach-patient': 'RED_ALERT_ALREADY_ATTACHED',
  'PUT /triage/red-alert/{}/emergency-call': 'RED_ALERT_NO_ANAPHYLAXIS_RISK',
  'GET /uas7-scores/eligibility': 'UAS7_NO_ACTIVE_RECORD',
  'POST /wheal-characteristics': 'RESOURCE_CONFLICT',
  'PUT /wheal-characteristics/{}': 'RESOURCE_CONFLICT',
  'DELETE /wheal-characteristics/{}': 'RESOURCE_CONFLICT',
};

/** The Vietnamese sentence of each of those errors, from the sheet "MÃ LỖI TỔNG HỢP". */
const MESSAGES: Record<string, string> = {
  AAS7_RECORD_ALREADY_EXISTS_TODAY: 'Đã tồn tại nhật ký AAS trong ngày.',
  ANSWER_IMAGE_ALREADY_EXISTS: 'Ảnh đã được gắn vào câu trả lời này.',
  ATTACHMENT_IN_USE: 'Tệp đính kèm đang được sử dụng bởi ảnh tổn thương.',
  BRANCH_HAS_DEPENDENCIES: 'Chi nhánh vẫn còn phòng khám hoặc nhân viên.',
  CLINIC_HAS_EXAM_SESSIONS: 'Phòng khám đang có phiên khám.',
  CLINIC_NAME_ALREADY_EXISTS: 'Tên phòng khám đã tồn tại trong chi nhánh này.',
  DUPLICATE_EXAM_SEQUENCE: 'Số thứ tự phiên khám đã tồn tại trong hồ sơ.',
  EPISODE_HAS_CHILD_DATA: 'Đợt tổn thương vẫn còn vị trí hoặc hình ảnh đính kèm.',
  MEDICAL_RECORD_HAS_CHILD_DATA: 'Hồ sơ bệnh án vẫn còn dữ liệu con.',
  PATIENT_ALREADY_HAS_ACTIVE_RECORD: 'Bệnh nhân đã có hồ sơ bệnh án đang hoạt động.',
  PERSON_ALREADY_HAS_USER_ACCOUNT: 'Người đã có tài khoản.',
  PERSON_ALREADY_REGISTERED_AS_EMPLOYEE: 'Người đã có hồ sơ nhân viên.',
  PERSON_ALREADY_REGISTERED_AS_PATIENT: 'Người đã có hồ sơ bệnh nhân.',
  RED_ALERT_ALREADY_ATTACHED: 'Lượt sàng lọc báo động đỏ đã được gắn cho bệnh nhân khác.',
  RED_ALERT_NO_ANAPHYLAXIS_RISK: 'Lượt sàng lọc không có nguy cơ phản vệ nên không thể ghi nhận gọi cấp cứu.',
  RESOURCE_CONFLICT: 'Dữ liệu bị trùng hoặc đang được dùng.',
  ROLE_ALREADY_EXISTS: 'Tên vai trò đã tồn tại.',
  ROLE_IN_USE: 'Vai trò đang được sử dụng bởi tài khoản.',
  TEMPLATE_CODE_ALREADY_EXISTS: 'Mã mẫu phiếu đã tồn tại.',
  TEMPLATE_IN_USE: 'Mẫu phiếu đã được dùng để tạo hồ sơ bệnh án.',
  TEST_TYPE_ALREADY_EXISTS: 'Tên loại nghiệm pháp kích thích đã tồn tại.',
  TEST_TYPE_IN_USE: 'Loại nghiệm pháp đang được kết quả test tham chiếu.',
  UAS7_NO_ACTIVE_RECORD: 'Bệnh nhân không có hồ sơ bệnh án đang hoạt động để ghi điểm UAS7.',
  UAS7_OVERLAPPING_CYCLE: 'Đã tồn tại chu kỳ theo dõi UAS7 đang hoạt động bị trùng thời gian.',
};

export function onlyConflictOf(method: string, path: string): { key: string; message: string } | undefined {
  const key = ONLY_CONFLICT[`${method.toUpperCase()} ${path.replace(/\{[^}]+\}/g, '{}')}`];
  return key === undefined ? undefined : { key, message: MESSAGES[key] };
}
