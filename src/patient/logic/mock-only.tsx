import { useRouter } from 'expo-router';
import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';

import { ScreenHeader } from '@/patient/components/lesions/screen-header';
import { getApiBaseUrl } from '@/shared/api/client';
import { getCurrentSession } from '@/shared/auth/session';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { NotOnServer } from '@/shared/components/ui/not-on-server';

/**
 * Task 6.4. Wraps a patient screen whose data the backend does not have (appointment, notification settings, OTP, the clinical
 * steps of the intake). Without the backend the screen runs on its mock as before; with it the screen says the feature is not on
 * the server instead of showing mock data next to real data. The entries to these screens are hidden too, so this mostly catches
 * deep links. Same idea as `mockOnlyScreen` of the admin (task 6.14), with the patient header.
 * `getApiBaseUrl()` does not change while the app runs, so the screen's hooks always run in the same order.
 */
export function mockOnlyScreen<P extends object>(Screen: ComponentType<P>, title: string): ComponentType<P> {
  function MockOnlyScreen(props: P) {
    if (getApiBaseUrl()) {
      return <PatientNotOnServer title={title} />;
    }
    return <Screen {...props} />;
  }
  MockOnlyScreen.displayName = `MockOnly(${Screen.displayName ?? Screen.name ?? 'Screen'})`;
  return MockOnlyScreen;
}

/** The patient header with a back arrow over `NotOnServer`. Also used by a layout that stands in for a whole group of screens. */
export function PatientNotOnServer({ title }: { title: string }) {
  const router = useRouter();

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(getCurrentSession() ? '/today' : '/welcome');
    }
  }

  return (
    <AuthBackground>
      <ScreenHeader title={title} onBack={handleBack} />
      <View style={styles.content}>
        <NotOnServer />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
});
