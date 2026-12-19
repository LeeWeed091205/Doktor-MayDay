import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getAdminProfile } from '@/admin/api/profile';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { logout } from '@/shared/auth/logout';
import { AdminMenuRow } from '@/admin/components/admin-menu-row';
import { AdminProfileCard } from '@/admin/components/admin-profile-card';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { Routes } from '@/routes';

/**
 * AD-70 "Cá nhân": who the admin is (read-only) and the sign-out row. The rows of the design that the backend has no API for
 * (sessions and devices, security and 2FA, my log, configuration) were removed on 2026-12-13: the backend is the source of truth.
 */
export default function AdminMeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(getAdminProfile);
  const signingOut = useRef(false);

  // ASSUMPTION: no confirmation sheet, because AD-70 draws none (the doctor's BS-63 has one). The admin session is
  // memory-only, so there is nothing to send first besides AUTH_LOGOUT. The gate keeps `allowed` while the layout is
  // mounted, so the screen has to leave by itself after the session is cleared.
  async function handleSignOut() {
    if (signingOut.current) {
      return;
    }
    signingOut.current = true;
    try {
      await logout();
      router.replace('/admin/login');
    } finally {
      signingOut.current = false;
    }
  }

  const signOutRow = <AdminMenuRow icon="LogoutOutlined" label="Đăng xuất" destructive onPress={handleSignOut} />;

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        {/* Profile has no empty state, so `isEmpty` is not given. The title of the load error is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được hồ sơ">
          {(profile) => (
            <>
              <AdminProfileCard profile={profile} />
              <View>
                <AdminMenuRow icon="EditOutlined" label="Sửa thông tin cá nhân" onPress={() => router.push(Routes.admin.profilePerson())} />
                <AdminMenuRow icon="BankOutlined" label="Chi nhánh công tác" onPress={() => router.push(Routes.admin.profileEmployee())} />
                <AdminMenuRow icon="LockOutlined" label="Đổi mật khẩu" onPress={() => router.push(Routes.admin.password())} />
                {signOutRow}
              </View>
            </>
          )}
        </AdminResourceView>
        {/* ASSUMPTION: if the profile cannot load, the admin can still sign out. */}
        {resource.state.kind !== 'ready' ? signOutRow : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
});
