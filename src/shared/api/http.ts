import { ApiError, getApiBaseUrl, request, type RequestOptions } from '@/shared/api/client';

/**
 * Thin adapter over `request` of `client.ts` (bearer token, envelope, refresh token and the session-expired screen live
 * there) for the screens written by hand against the endpoints the backend really has. The backend answers code "9994"
 * for "no data / end of list": here that is `null` instead of an error.
 */
const CODE_NO_DATA = '9994';

export function isRealApiEnabled(): boolean {
  return getApiBaseUrl() !== undefined;
}

export async function apiRequest<T>(path: string, options?: RequestOptions): Promise<T> {
  try {
    return await request<T>(path, options);
  } catch (error) {
    if (error instanceof ApiError && error.code === CODE_NO_DATA) {
      return null as T;
    }
    throw error;
  }
}
