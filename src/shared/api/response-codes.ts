/**
 * The 13 response codes of the API design (sheet "MÃ LỖI TỔNG HỢP", part A; `StandardResponseCode` of the backend). Every
 * response carries one of them in `code`. Compare with these names, never with a bare number: the codes changed once
 * already (the 99xx ones are gone).
 */
export const ResponseCode = {
  OK: '1000',
  INVALID_REQUEST: '1001',
  AUTHENTICATION_REQUIRED: '1002',
  ACCESS_DENIED: '1003',
  RESOURCE_NOT_FOUND: '1004',
  CONFLICT: '1005',
  RATE_LIMITED: '1006',
  INVALID_CREDENTIALS: '1007',
  VERIFICATION_FAILED: '1008',
  FILE_TOO_LARGE: '1009',
  UNSUPPORTED_MEDIA_TYPE: '1010',
  SERVICE_UNAVAILABLE: '1011',
  INTERNAL_ERROR: '1012',
} as const;

export type ResponseCodeValue = (typeof ResponseCode)[keyof typeof ResponseCode];

/**
 * The standard English `message` of each code, which the backend sends when it has nothing more precise to say, and what the
 * app shows instead. Any other `message` is the backend's own sentence and is shown as it is.
 */
const STANDARD_MESSAGES: Record<string, { sent: string; shown: string }> = {
  [ResponseCode.INVALID_REQUEST]: { sent: 'Request contains invalid fields', shown: 'Dữ liệu gửi lên chưa hợp lệ. Kiểm tra lại các ô đã nhập.' },
  [ResponseCode.AUTHENTICATION_REQUIRED]: { sent: 'Authentication is required', shown: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.' },
  [ResponseCode.ACCESS_DENIED]: { sent: 'Access is denied', shown: 'Bạn không có quyền thực hiện thao tác này.' },
  [ResponseCode.RESOURCE_NOT_FOUND]: { sent: 'Resource was not found', shown: 'Không tìm thấy dữ liệu. Có thể đã bị xoá.' },
  [ResponseCode.CONFLICT]: { sent: 'Request conflicts with the current resource state', shown: 'Dữ liệu bị trùng hoặc đang được dùng nên không thực hiện được.' },
  [ResponseCode.RATE_LIMITED]: { sent: 'Too many requests', shown: 'Bạn thao tác quá nhanh. Đợi một lát rồi thử lại.' },
  [ResponseCode.INVALID_CREDENTIALS]: { sent: 'Invalid username/phone number or password', shown: 'Tài khoản hoặc mật khẩu không đúng.' },
  [ResponseCode.VERIFICATION_FAILED]: { sent: 'Verification failed or expired', shown: 'Mã xác thực không đúng hoặc đã hết hạn.' },
  [ResponseCode.FILE_TOO_LARGE]: { sent: 'File exceeds the allowed size', shown: 'Tệp quá lớn. Hãy chọn tệp nhỏ hơn.' },
  [ResponseCode.UNSUPPORTED_MEDIA_TYPE]: { sent: 'Media type is not supported', shown: 'Loại tệp này không được hỗ trợ.' },
  [ResponseCode.SERVICE_UNAVAILABLE]: { sent: 'Service is temporarily unavailable', shown: 'Máy chủ đang tạm ngừng. Thử lại sau ít phút.' },
  [ResponseCode.INTERNAL_ERROR]: { sent: 'An unexpected error occurred', shown: 'Máy chủ gặp lỗi. Thử lại sau ít phút.' },
};

/** The sentence to show for an error answer; undefined when the backend sent neither a known code nor a message. */
export function responseMessage(code: string | undefined, message: string | undefined): string | undefined {
  const standard = code === undefined ? undefined : STANDARD_MESSAGES[code];
  return message && message !== standard?.sent ? message : standard?.shown;
}
