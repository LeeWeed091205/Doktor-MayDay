import { API_PREFIX, getRealApiBaseUrl } from '@/shared/api/config';
import type { LoginResponse } from '@/shared/api/generated/schema';
import { ResponseCode, responseMessage, type ResponseCodeValue } from '@/shared/api/response-codes';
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

/**
 * `status` is the HTTP status when the server answered; it is undefined for network failures and bad config.
 * `code` is one of `ResponseCode` (response-codes.ts), for example '1007' for a wrong password.
 * `errorKey` names the exact error (ErrorCode of the API design), for example 'ROLE_IN_USE'. The backend does not send it: it is
 * filled in for a conflict when the endpoint can answer only one (conflicts.ts), and is undefined otherwise. So check `code`
 * first, and never rely on the key being there.
 * The message is a Vietnamese sentence that can be shown as it is.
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

/** True for an answer of the backend with this code. */
export function isApiError(error: unknown, code: ResponseCodeValue): error is ApiError {
  return error instanceof ApiError && error.code === code;
}

/** `data` of an error envelope. Only an unexpected server error has a `trace_id`, which finds it in the backend's log. */
type ErrorData = { trace_id?: string | null };

function errorData(data: unknown): ErrorData {
  return data !== null && typeof data === 'object' ? (data as ErrorData) : {};
}

/**
 * Why the session ended. `replaced`: the account signed in on another device, or its password changed. The backend allows one
 * session per account and answers 401 (code 1002) with its own sentence for this; `expired` is any other rejected token.
 */
export type SessionEndReason = 'expired' | 'replaced';

type SessionExpiredHandler = (reason: SessionEndReason) => void;

/** The start of the backend's sentence for a session replaced by a sign-in elsewhere (`JwtTokenProvider.SESSION_REPLACED_MESSAGE`). */
const SESSION_REPLACED_PREFIX = 'Phiên đăng nhập đã hết hiệu lực do tài khoản được đăng nhập trên thiết bị khác';

function sessionEndReason(message: string | undefined): SessionEndReason {
  return message?.startsWith(SESSION_REPLACED_PREFIX) ? 'replaced' : 'expired';
}

let onSessionExpired: SessionExpiredHandler | null = null;
// The token that already raised the handler, so a screen firing several calls at once opens the expired screen once.
let expiredToken: string | null = null;

/** Registered once by the root layout: opens the "session expired" screen of the signed-in role. */
export function setSessionExpiredHandler(handler: SessionExpiredHandler | null): void {
  onSessionExpired = handler;
}

/**
 * True when the server rejected the token itself (1002). A 401 that carries another code is not one: for example a wrong
 * current password on AUTH_CHANGE_PASSWORD answers 401 with code 1007, and the user must stay signed in.
 */
function isSessionExpired(status: number, code: string | undefined): boolean {
  return status === 401 && (code === undefined || code === ResponseCode.AUTHENTICATION_REQUIRED);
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
  if (!response.ok || (code !== undefined && code !== ResponseCode.OK)) {
    if (token && isSessionExpired(response.status, code)) {
      if (retryOnExpiry !== false && (await refreshTokens(token))) {
        return request<T>(path, { ...options, retryOnExpiry: false });
      }
      if (!silentExpiry && expiredToken !== token) {
        expiredToken = token;
        onSessionExpired?.(sessionEndReason(envelope?.message));
      }
    }
    const traceId = errorData(envelope?.data).trace_id;
    const message = responseMessage(code, envelope?.message) ?? `Máy chủ trả lỗi ${response.status}.`;
    throw new ApiError(traceId ? `${message} Mã tra cứu: ${traceId}.` : message, response.status, code);
  }
  if (!envelope) {
    throw new ApiError('Phản hồi của máy chủ không đọc được.', response.status);
  }
  return envelope.data;
}
