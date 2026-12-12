/**
 * Base URL of the backend. Empty or unset means "not configured yet": callers fall back to mock data.
 * Expo only inlines a static `process.env.EXPO_PUBLIC_*` property access (no destructuring, no `process.env[...]`).
 */
export function getApiBaseUrl(): string | undefined {
  const url = process.env.EXPO_PUBLIC_API_URL?.trim();
  return url ? url.replace(/\/+$/, '') : undefined;
}

/** `status` is set when the server answered with an error; it is undefined for network failures and bad config. */
export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError('EXPO_PUBLIC_API_URL chưa được cấu hình.');
  }

  const headers = { Accept: 'application/json', ...(init?.headers as Record<string, string> | undefined) };

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, { ...init, headers });
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
  }

  if (!response.ok) {
    throw new ApiError(`Máy chủ trả lỗi ${response.status}.`, response.status);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError('Phản hồi của máy chủ không đọc được.', response.status);
  }
}
