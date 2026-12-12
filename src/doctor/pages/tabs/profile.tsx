import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/shared/api/client';
import { getProfile, ProfileApiError, type DoctorProfile } from '@/doctor/api/profile';
import { clearSession } from '@/shared/auth/session';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { InfoCard } from '@/doctor/components/profile/info-card';
import { LogoutSheet } from '@/doctor/components/profile/logout-sheet';
import { MenuRow } from '@/doctor/components/profile/menu-row';
import { ProfileHero } from '@/doctor/components/profile/profile-hero';
import { ProfileError, ProfileLoading } from '@/doctor/components/profile/profile-states';
import { ThemedText } from '@/shared/components/themed-text';
import { FontFamily } from '@/shared/constants/theme';

type LoadState = { kind: 'loading' } | { kind: 'ready'; profile: DoctorProfile } | { kind: 'error'; error: unknown };

/**
 * Tab "Cá nhân": BS-60 (profile and settings) and the sign-out sheet BS-63. "Đổi mật khẩu", "Cài đặt thông báo" and
 * "Mẫu bệnh án" open their screens; "Cỡ chữ" and "Trợ giúp & hỗ trợ" are display only (no design screen behind them).
 */
export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const load = useCallback(() => {
    let active = true;
    getProfile()
      .then((result) => active && setState({ kind: 'ready', profile: result.profile }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => load(), [load]);

  function handleRetry() {
    setState({ kind: 'loading' });
    load();
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await clearSession();
      router.replace('/login');
    } finally {
      // An unexpected failure must not leave the sheet stuck on its loading button.
      setSigningOut(false);
    }
  }

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        <ThemedText accessibilityRole="header" style={styles.title}>
          Cá nhân
        </ThemedText>

        {state.kind === 'loading' ? <ProfileLoading /> : null}

        {state.kind === 'error' ? (
          <ProfileError
            status={state.error instanceof ApiError ? state.error.status : undefined}
            traceId={state.error instanceof ProfileApiError ? state.error.traceId : undefined}
            onRetry={handleRetry}
          />
        ) : null}

        {state.kind === 'ready' ? (
          <>
            <ProfileHero name={state.profile.name} email={state.profile.email} />
            <InfoCard profile={state.profile} />
            <View>
              <MenuRow icon="LockOutlined" label="Đổi mật khẩu" onPress={() => router.push('/account/password')} />
              <MenuRow icon="BellOutlined" label="Cài đặt thông báo" onPress={() => router.push('/account/notifications')} />
              <MenuRow
                icon="ProfileOutlined"
                label="Mẫu bệnh án"
                hint="Quyền quản lý mẫu"
                onPress={() => router.push('/account/templates')}
              />
              <MenuRow icon="FontSizeOutlined" label="Cỡ chữ" hint="Lớn" />
              <MenuRow icon="QuestionCircleOutlined" label="Trợ giúp & hỗ trợ" />
              <MenuRow icon="LogoutOutlined" label="Đăng xuất" destructive onPress={() => setSheetOpen(true)} />
            </View>
          </>
        ) : null}
      </ScrollView>

      {sheetOpen ? (
        <LogoutSheet loading={signingOut} onCancel={() => setSheetOpen(false)} onConfirm={handleSignOut} />
      ) : null}
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  title: {
    fontFamily: FontFamily.heading,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: 700,
  },
});
