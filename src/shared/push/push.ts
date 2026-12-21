import type { Href } from 'expo-router';

// Push notifications exist on Android only (push.android.ts): the backend sends them through Firebase, and on an iPhone the
// device token is an APNs one. Web and iOS get these empty versions, so they do not load expo-notifications.

/** Registers this phone for the signed-in account and opens `inbox` when a notification is tapped; null: not signed in. */
export function usePushNotifications(_inbox: Href | null): void {}

/** Stops the notifications of the account that signs out. */
export function releasePushToken(): void {}
