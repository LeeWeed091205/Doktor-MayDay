import { getApiBaseUrl, request } from '@/shared/api/client';

/**
 * `request` of `client.ts` (bearer token, envelope, refresh token and the session-expired screen live there) under the name the
 * screens written by hand use. New code calls the generated functions in `services/` instead.
 */
export const apiRequest = request;

export function isRealApiEnabled(): boolean {
  return getApiBaseUrl() !== undefined;
}
