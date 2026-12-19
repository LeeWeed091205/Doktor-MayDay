import { useRouter } from 'expo-router';
import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';

import { AdminScreenHeader } from '@/admin/components/screen-header';
import { getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { NotOnServer } from '@/shared/components/ui/not-on-server';

/**
 * Task 6.14. Wraps an admin screen whose data the backend does not have (audit log, HIS, export, rules, dashboards...).
 * Without the backend the screen runs on its mock as before; with it the screen says the feature is not on the server instead
 * of showing mock data next to real data. The entry rows to these screens are hidden too, so this mostly catches deep links.
 * `getApiBaseUrl()` does not change while the app runs, so the screen's hooks always run in the same order.
 */
export function mockOnlyScreen<P extends object>(Screen: ComponentType<P>, title: string): ComponentType<P> {
  function MockOnlyScreen(props: P) {
    if (getApiBaseUrl()) {
      return <AdminNotOnServer title={title} />;
    }
    return <Screen {...props} />;
  }
  MockOnlyScreen.displayName = `MockOnly(${Screen.displayName ?? Screen.name ?? 'Screen'})`;
  return MockOnlyScreen;
}

function AdminNotOnServer({ title }: { title: string }) {
  const router = useRouter();

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/overview');
    }
  }

  return (
    <AuthBackground>
      <AdminScreenHeader title={title} onBack={handleBack} />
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
