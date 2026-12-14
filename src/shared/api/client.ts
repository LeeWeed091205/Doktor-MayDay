import { API_PREFIX, getRealApiBaseUrl } from '@/shared/api/config';
import type { LoginResponse } from '@/shared/api/generated/schema';
import { getCurrentSession, replaceTokens } from '@/shared/auth/session';

/**
 * Base URL of the backend, including the `/api/v1` prefix of the spec (sheet "ĐẶC TẢ API"), for example
 * `http://10.0.2.2:8080/api/v1`. Empty or unset means "not configured yet": callers fall back to mock data.
 * Expo only inlines a static `process.env.EXPO_PUBLIC_*` property access (no destructuring, no `process.env[...]`).
 */
export function getApiBaseUrl(): string | undefined {
  // `EXPO_PUBLIC_API_TARGET=local|vps` (see config.ts) wins over `EXPO_PUBLIC_API_URL` when it is set.
  const target = getRealApiBaseUrl();
  if (target) {
    return `${target}${API_PREFIX}`;
  }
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
 * `errorKey` names the exact error (ErrorCode), for example 'PASSWORD_INCORRECT' or 'USER_PHONE_ALREADY_EXISTS': several
 * errors share one code (9996 is every "already exists"), so check the key when the screen must tell them apart.
 * The message is the backend's Vietnamese `detail` when it sends one.
 */
export class ApiError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly errorKey?: string;

  constructor(message: string, status?: number, code?: string, errorKey?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errorKey = errorKey;
  }
}

/** `data` of an error envelope: `{ "error_key": "PASSWORD_INCORRECT", "detail": "Mật khẩu không chính xác" }`. */
type ErrorData = { error_key?: string; detail?: string };

function errorData(data: unknown): ErrorData {
  return data !== null && typeof data === 'object' ? (data as ErrorData) : {};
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
  /**
   * Do not open the session-expired screen when the token is rejected (after the refresh also failed): the caller
   * handles it, as the startup check does by sending the user to sign in.
   */
  silentExpiry?: boolean;
  /** Internal: false on the retry after a token refresh, so a call is retried at most once. */
  retryOnExpiry?: boolean;
};

// The refresh in flight, shared by every call that failed at the same time: refresh tokens are single-use.
let refreshing: Promise<boolean> | null = null;

/**
 * Spec AUTH_REFRESH_TOKEN. True when the call that failed with `failedToken` can be retried: the tokens were refreshed
 * now, or by another call meanwhile. False when there is no refresh token or the backend refused it.
 */
function refreshTokens(failedToken: string): Promise<boolean> {
  const session = getCurrentSession();
  if (!session) {
    return Promise.resolve(false);
  }
  if (session.token !== failedToken) {
    return Promise.resolve(true);
  }
  const refreshToken = session.refreshToken;
  if (!refreshToken) {
    return Promise.resolve(false);
  }
  if (!refreshing) {
    // `request`, not the generated service: the services import this file.
    refreshing = request<LoginResponse>('/auth/refresh-token', {
      method: 'POST',
      anonymous: true,
      retryOnExpiry: false,
      body: { refresh_token: refreshToken },
    })
      .then(async (tokens) => {
        // The user may have signed out, or signed in again, while the call was running.
        if (getCurrentSession()?.refreshToken !== refreshToken || !tokens.access_token || !tokens.refresh_token) {
          return false;
        }
        await replaceTokens(tokens.access_token, tokens.refresh_token);
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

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

  const { body, query, anonymous, silentExpiry, retryOnExpiry, headers: extraHeaders, ...init } = options;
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
    if (token && isSessionExpired(response.status, code)) {
      if (retryOnExpiry !== false && (await refreshTokens(token))) {
        return request<T>(path, { ...options, retryOnExpiry: false });
      }
      if (!silentExpiry && expiredToken !== token) {
        expiredToken = token;
        onSessionExpired?.();
      }
    }
    // `message` is the generic English text of the code ("User is not validated"); `detail` says what went wrong.
    const { error_key: errorKey, detail } = errorData(envelope?.data);
    throw new ApiError(
      detail || envelope?.message || `Máy chủ trả lỗi ${response.status}.`,
      response.status,
      code,
      errorKey,
    );
  }
  if (!envelope) {
    throw new ApiError('Phản hồi của máy chủ không đọc được.', response.status);
  }
  return envelope.data;
}
