import { getApiBaseUrl } from '@/shared/api/client';
import * as authService from '@/shared/api/services/auth';
import { clearSession, getCurrentSession } from '@/shared/auth/session';
import { releasePushToken } from '@/shared/push/push';

/**
 * Signs out: tells the backend (AUTH_LOGOUT, which also revokes the refresh token) when one is configured, then clears
 * the session on the device. The local session is cleared even when the call fails (an invalid or expired token still
 * signs the app out), and a rejected token here does not open the "session expired" screen.
 */
export async function logout(): Promise<void> {
  const session = getCurrentSession();
  if (getApiBaseUrl() && session?.token) {
    try {
      await authService.logout({ body: { refresh_token: session.refreshToken } }, { silentExpiry: true });
    } catch {
      // Nothing to do: the device forgets the session either way.
    }
  }
  releasePushToken();
  await clearSession();
}
