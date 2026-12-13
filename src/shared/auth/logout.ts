import { getApiBaseUrl, request } from '@/shared/api/client';
import { clearSession, getCurrentSession } from '@/shared/auth/session';

/**
 * Signs out: tells the backend (spec AUTH_LOGOUT) when one is configured, then clears the session on the device.
 * The local session is cleared even when the call fails (spec: an invalid or expired token still signs the app out).
 */
export async function logout(): Promise<void> {
  if (getApiBaseUrl() && getCurrentSession()?.token) {
    try {
      await request<unknown>('/auth/logout', { method: 'POST' });
    } catch {
      // Nothing to do: the device forgets the session either way.
    }
  }
  await clearSession();
}
