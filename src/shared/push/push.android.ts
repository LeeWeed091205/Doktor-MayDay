import { isRunningInExpoGo } from 'expo';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';

import { getApiBaseUrl } from '@/shared/api/client';
import * as notificationService from '@/shared/api/services/notification';
import { getCurrentSession } from '@/shared/auth/session';

type Notifications = typeof import('expo-notifications');

// The channel named in app.json (`defaultChannel`): Firebase puts a notification that names no channel in it.
const CHANNEL = 'default';

/** "<user id>:<token>" the backend already has, so one app run does not send the same token twice. */
let sent: string | undefined;
/** The removal of the last account's token; the next account waits for it, so its own token is not the one removed. */
let releasing: Promise<void> = Promise.resolve();

/**
 * Expo Go has no push on Android since SDK 53, and expo-notifications throws there as soon as it is imported: it is loaded
 * only in a development or release build, and only with a backend.
 */
function available(): boolean {
  return !isRunningInExpoGo() && getApiBaseUrl() !== undefined;
}

/** Push is an extra: the inbox works without it, so a failure is only logged for the developer. */
function report(error: unknown): void {
  if (__DEV__) {
    console.warn('Push notifications are off:', error instanceof Error ? error.message : error);
  }
}

/** NOTIFICATIONS_SET_DEVTOKEN: ties this phone to the signed-in account. */
async function sendToken(token: unknown): Promise<void> {
  const userId = getCurrentSession()?.userId;
  if (typeof token !== 'string' || userId === undefined) {
    return;
  }
  const key = `${userId}:${token}`;
  if (key === sent) {
    return;
  }
  sent = key;
  try {
    await notificationService.setDevToken({ body: { fcm_token: token, device_type: 'android' } }, { silentExpiry: true });
  } catch (error) {
    sent = undefined;
    throw error;
  }
}

async function register(notifications: Notifications): Promise<void> {
  await releasing;
  // Android 13 shows the permission prompt only once a channel exists.
  await notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Thông báo',
    importance: notifications.AndroidImportance.HIGH,
  });
  let { status } = await notifications.getPermissionsAsync();
  // Asked once: whoever refused can still turn it on in the phone's settings.
  if (status === 'undetermined') {
    ({ status } = await notifications.requestPermissionsAsync());
  }
  if (status !== 'granted') {
    return;
  }
  // Fails when the build has no google-services.json (task 7.18).
  await sendToken((await notifications.getDevicePushTokenAsync()).data);
}

/** Registers this phone for the signed-in account and opens `inbox` when a notification is tapped; null: not signed in. */
export function usePushNotifications(inbox: Href | null): void {
  useEffect(() => {
    if (inbox === null || !available()) {
      return;
    }
    let active = true;
    const subscriptions: { remove(): void }[] = [];

    import('expo-notifications')
      .then((notifications) => {
        if (!active) {
          return;
        }
        // Also show what arrives while the app is open. Android drops the banner without a sound.
        notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
          }),
        });

        const openInbox = () => {
          notifications.clearLastNotificationResponse();
          router.navigate(inbox);
        };
        // The tap that started the app came before this listener.
        if (notifications.getLastNotificationResponse()) {
          openInbox();
        }
        subscriptions.push(
          notifications.addNotificationResponseReceivedListener(openInbox),
          // Firebase may replace the token while the app runs.
          notifications.addPushTokenListener((token) => void sendToken(token.data).catch(report)),
        );
        return register(notifications);
      })
      .catch(report);

    return () => {
      active = false;
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, [inbox]);
}

/**
 * Stops the notifications of the account that signs out: the design has no API that forgets a token, so Firebase drops it
 * and the next sign-in gets a new one. Not awaited, so signing out does not depend on Firebase.
 */
export function releasePushToken(): void {
  if (!available()) {
    return;
  }
  sent = undefined;
  releasing = import('expo-notifications')
    .then((notifications) => notifications.unregisterForNotificationsAsync())
    .catch(report);
}
