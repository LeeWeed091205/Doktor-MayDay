import { getCurrentSession } from '@/shared/auth/session';

/**
 * Base URL of the backend, including the `/api/v1` prefix of the spec (sheet "ĐẶC TẢ API"), for example
 * `http://10.0.2.2:8080/api/v1`. Empty or unset means "not configured yet": callers fall back to mock data.
 * Expo only inlines a static `process.env.EXPO_PUBLIC_*` property access (no destructuring, no `process.env[...]`).
 */
export function getApiBaseUrl(): string | undefined {
  const url = process.env.EXPO_PUBLIC_API_URL?.trim();
  return url ? url.replace(/\/+$/, '') : undefined;
}

/** Every response of the backend is wrapped in this envelope (spec: `BaseResponse<T>`). */
export type BaseResponse<T> = {
  code: string;
  message: string;
  data: T;
};

/** `data` of the list endpoints that page with `page` / `page_size` (spec: ADMIN_LIST_*). */
export type Page<T> = {
  items: T[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
};

/** `data` of the list endpoints that return a Spring `Page` (spec: MEDICAL_RECORDS_LIST_MEDICAL_RECORDS). */
export type SpringPage<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
};

// Response codes follow the backend (backend/.../common/exception/StandardResponseCode.java), not the older sheet
// "MÃ LỖI TỔNG HỢP": only 1000 is success, and 1001 means the backend cannot reach its database.
const SUCCESS_CODES = new Set(['1000']);

/**
 * `status` is the HTTP status when the server answered; it is undefined for network failures and bad config.
 * `code` is the backend's own response code (StandardResponseCode), for example '9995' for a wrong password.
 */
export class ApiError extends Error {
  readonly status?: number;
  readonly code?: string;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** Code of an expired, invalid or missing token (TOKEN_INVALID). */
const SESSION_EXPIRED_CODES = new Set(['9998']);

type SessionExpiredHandler = () => void;

let onSessionExpired: SessionExpiredHandler | null = null;
// The token that already raised the handler, so a screen firing several calls at once opens the expired screen once.
let expiredToken: string | null = null;

/** Registered once by the root layout: opens the "session expired" screen of the signed-in role. */
export function setSessionExpiredHandler(handler: SessionExpiredHandler | null): void {
  onSessionExpired = handler;
}

/**
 * True when the server rejected the token itself. A 401 that carries another code is not one: for example a wrong
 * current password on AUTH_CHANGE_PASSWORD answers 401 with code 9995, and the user must stay signed in.
 */
function isSessionExpired(status: number, code: string | undefined): boolean {
  if (code !== undefined) {
    return SESSION_EXPIRED_CODES.has(code);
  }
  return status === 401;
}

export type RequestOptions = Omit<RequestInit, 'body'> & {
  /** A plain object is sent as JSON; FormData is sent as multipart. */
  body?: unknown;
  /** Query string parameters; undefined, null and empty values are left out. */
  query?: Record<string, string | number | boolean | undefined | null>;
  /** Leave out the bearer token (login, forgot password...). */
  anonymous?: boolean;
};

function buildQuery(query: RequestOptions['query']): string {
  if (!query) {
    return '';
  }
  const parts = Object.entries(query)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

/** Calls the backend and returns `data` of its envelope. Throws ApiError on network errors and on any non-success code. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError('EXPO_PUBLIC_API_URL chưa được cấu hình.');
  }

  const { body, query, anonymous, headers: extraHeaders, ...init } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(extraHeaders as Record<string, string> | undefined),
  };

  const token = anonymous ? undefined : getCurrentSession()?.token;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}${buildQuery(query)}`, { ...init, headers, body: payload });
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
  }

  let envelope: BaseResponse<T> | undefined;
  try {
    envelope = (await response.json()) as BaseResponse<T>;
  } catch {
    envelope = undefined;
  }

  const code = envelope?.code !== undefined && envelope?.code !== null ? String(envelope.code) : undefined;
  if (!response.ok || (code !== undefined && !SUCCESS_CODES.has(code))) {
    if (token && isSessionExpired(response.status, code) && expiredToken !== token) {
      expiredToken = token;
      onSessionExpired?.();
    }
    throw new ApiError(envelope?.message || `Máy chủ trả lỗi ${response.status}.`, response.status, code);
  }
  if (!envelope) {
    throw new ApiError('Phản hồi của máy chủ không đọc được.', response.status);
  }
  return envelope.data;
}
