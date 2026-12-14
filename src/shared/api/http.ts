import { ApiError } from '@/shared/api/client';
import { API_PREFIX, getRealApiBaseUrl } from '@/shared/api/config';
import { getCurrentSession } from '@/shared/auth/session';

/**
 * Client for the endpoints the backend really has (`/api/v1/...`, Swagger at `/swagger-ui.html`).
 *
 * Every answer of the backend is wrapped as `{ code, message, data }`; `code` "1000" is success and "9994" is "no data / end of
 * list". Errors come with a non-2xx status and the same wrapper, where `data` is `{ error_key, detail }`.
 * The token is the one of the current session; this module does not sign anyone in.
 */

const CODE_OK = '1000';
const CODE_NO_DATA = '9994';

type Envelope<T> = {
  code?: string;
  message?: string;
  data?: T | { error_key?: string; detail?: string } | null;
};

/** An error the backend answered with; `code`, `errorKey` and `detail` come from its wrapper. */
export class BackendError extends ApiError {
  readonly code?: string;
  readonly errorKey?: string;

  constructor(message: string, status: number | undefined, details: { code?: string; errorKey?: string } = {}) {
    super(message, status);
    this.name = 'BackendError';
    this.code = details.code;
    this.errorKey = details.errorKey;
  }
}

export function isRealApiEnabled(): boolean {
  return getRealApiBaseUrl() !== undefined;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = getRealApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError('EXPO_PUBLIC_API_TARGET chưa được cấu hình.');
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
    ...(init?.headers as Record<string, string> | undefined),
  };
  const token = getCurrentSession()?.token;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${API_PREFIX}${path}`, { ...init, headers });
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
  }

  let body: Envelope<T> | undefined;
  try {
    body = (await response.json()) as Envelope<T>;
  } catch {
    body = undefined;
  }

  if (!response.ok) {
    const data = body?.data;
    const detail = data && typeof data === 'object' && 'detail' in data ? data.detail : undefined;
    const errorKey = data && typeof data === 'object' && 'error_key' in data ? data.error_key : undefined;
    throw new BackendError(detail ?? body?.message ?? `Máy chủ trả lỗi ${response.status}.`, response.status, {
      code: body?.code,
      errorKey,
    });
  }

  if (!body || (body.code !== CODE_OK && body.code !== CODE_NO_DATA)) {
    throw new BackendError(body?.message ?? 'Phản hồi của máy chủ không đọc được.', response.status, { code: body?.code });
  }

  return body.data as T;
}
