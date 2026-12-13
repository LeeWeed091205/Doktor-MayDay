import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import { getPersonProfile } from '@/shared/api/services/profile';
import { clearSession, getCurrentSession, loadSession, type Session } from '@/shared/auth/session';

/**
 * Startup check (window navigation G1): reads the stored session and, with the backend configured, asks
 * PROFILE_PERSON_GET whether its token still works. The API client refreshes an expired access token on its own.
 *
 * A session the backend refuses (a mock session, or a refresh token that expired or was revoked) is cleared and null
 * comes back, so the gate sends the user to sign in instead of opening the "session expired" screen. Without network the
 * stored session is kept, as before.
 */
export async function restoreSession(): Promise<Session | null> {
  const stored = await loadSession();
  if (!stored || !getApiBaseUrl()) {
    return stored;
  }
  try {
    await getPersonProfile(undefined, { silentExpiry: true });
    // The tokens may have been refreshed during the call.
    return getCurrentSession();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await clearSession();
      return null;
    }
    return stored;
  }
}
