import { Platform } from 'react-native';

/**
 * Which backend the screens that are wired to the real API talk to.
 *
 * `EXPO_PUBLIC_API_TARGET` picks the address: `local` uses `EXPO_PUBLIC_API_URL_LOCAL`, `vps` uses `EXPO_PUBLIC_API_URL_VPS`.
 * Unset (or the chosen address empty) means "not configured": the wired functions fall back to their mock data, as before.
 * This is separate from `EXPO_PUBLIC_API_URL` of `client.ts`, which only the older functions with guessed paths still read,
 * so turning the real API on does not switch those to paths the backend does not have.
 *
 * Expo only inlines a static `process.env.EXPO_PUBLIC_*` property access (no destructuring, no `process.env[...]`).
 */
export type ApiTarget = 'local' | 'vps';

function clean(url: string | undefined): string | undefined {
  const trimmed = url?.trim();
  return trimmed ? trimmed.replace(/\/+$/, '') : undefined;
}

export function getApiTarget(): ApiTarget | undefined {
  const target = process.env.EXPO_PUBLIC_API_TARGET?.trim().toLowerCase();
  return target === 'local' || target === 'vps' ? target : undefined;
}

/**
 * On the Android Emulator `localhost` is the emulator itself; the host machine is 10.0.2.2. When the port is forwarded with
 * `adb reverse tcp:8080 tcp:8080`, set `EXPO_PUBLIC_API_ANDROID_REVERSE=1` to keep `localhost` as it is: on some emulators
 * the app process cannot reach 10.0.2.2 even though the emulator's shell can.
 */
function forAndroidEmulator(url: string): string {
  if (Platform.OS !== 'android' || process.env.EXPO_PUBLIC_API_ANDROID_REVERSE === '1') {
    return url;
  }
  return url.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/, '$110.0.2.2');
}

/** Base URL of the real backend (without `/api/v1`), or undefined when the real API is not switched on. */
export function getRealApiBaseUrl(): string | undefined {
  const target = getApiTarget();
  if (!target) {
    return undefined;
  }
  const url = target === 'vps' ? clean(process.env.EXPO_PUBLIC_API_URL_VPS) : clean(process.env.EXPO_PUBLIC_API_URL_LOCAL);
  return url ? forAndroidEmulator(url) : undefined;
}

/** Prefix of every endpoint of the backend. */
export const API_PREFIX = '/api/v1';
