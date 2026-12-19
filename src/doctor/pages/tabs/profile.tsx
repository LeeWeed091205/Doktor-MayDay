import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import { getProfile, ProfileApiError, removeAvatar, uploadAvatar, type DoctorProfile } from '@/doctor/api/profile';
import { logout } from '@/shared/auth/logout';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { InfoCard } from '@/doctor/components/profile/info-card';
import { LogoutSheet } from '@/doctor/components/profile/logout-sheet';
import { MenuRow } from '@/doctor/components/profile/menu-row';
import { ProfileHero } from '@/doctor/components/profile/profile-hero';
import { ProfileError, ProfileLoading } from '@/doctor/components/profile/profile-states';
import { showAlert } from '@/shared/components/ui/dialog';
import { Routes } from '@/routes';

type LoadState = { kind: 'loading' } | { kind: 'ready'; profile: DoctorProfile } | { kind: 'error'; error: unknown };

/**
 * Tab "Cá nhân": BS-60 (profile and settings) and the sign-out sheet BS-63. "Đổi mật khẩu", "Cài đặt thông báo" and
 * "Mẫu bệnh án" open their screens. "Cỡ chữ" and "Trợ giúp & hỗ trợ" were removed: they only displayed, with no screen behind them.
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

  async function pickAvatar(source: 'camera' | 'library') {
    try {
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 };
      const result =
        source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      await uploadAvatar({ uri: asset.uri, fileName: asset.fileName, fileSize: asset.fileSize, mimeType: asset.mimeType, webFile: asset.file });
      handleRetry();
    } catch (error) {
      showAlert('Không đổi được ảnh', error instanceof ApiError ? error.message : 'Thử lại sau.');
    }
  }

  async function dropAvatar() {
    try {
      await removeAvatar();
      handleRetry();
    } catch (error) {
      showAlert('Không xoá được ảnh', error instanceof ApiError ? error.message : 'Thử lại sau.');
    }
  }

  function handleEditAvatar(hasPhoto: boolean) {
    showAlert('Ảnh đại diện', undefined, [
      { text: 'Chọn từ thư viện', onPress: () => void pickAvatar('library') },
      { text: 'Chụp ảnh', onPress: () => void pickAvatar('camera') },
      ...(hasPhoto ? [{ text: 'Xoá ảnh', style: 'destructive' as const, onPress: () => void dropAvatar() }] : []),
      { text: 'Đóng', style: 'cancel' as const },
    ]);
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await logout();
      router.replace('/login');
    } finally {
      // An unexpected failure must not leave the sheet stuck on its loading button.
      setSigningOut(false);
    }
  }

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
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
            <ProfileHero
              name={state.profile.name}
              email={state.profile.email}
              avatarUrl={state.profile.avatarUrl}
              onEditAvatar={getApiBaseUrl() ? () => handleEditAvatar(Boolean(state.profile.avatarUrl)) : undefined}
            />
            <InfoCard profile={state.profile} />
            <View>
              <MenuRow icon="EditOutlined" label="Sửa thông tin cá nhân" onPress={() => router.push(Routes.doctor.accountPerson())} />
              <MenuRow icon="BankOutlined" label="Chi nhánh công tác" onPress={() => router.push(Routes.doctor.accountEmployee())} />
              <MenuRow icon="MedicineBoxOutlined" label="Danh mục" onPress={() => router.push(Routes.doctor.accountCatalogs())} />
              <MenuRow icon="LockOutlined" label="Đổi mật khẩu" onPress={() => router.push('/account/password')} />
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
});
