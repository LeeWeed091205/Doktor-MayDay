import { useRouter, type Href } from 'expo-router';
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
import { Colors } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/**
 * AD-70 "Cá nhân": who the admin is (read-only) and the menu. "Phiên & thiết bị" and "Bảo mật & 2FA" are drawn as in the
 * design but lead nowhere: the design has no screen for them (ASSUMPTION). "Nhật ký của tôi" opens the audit log (AD-50).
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
                <AdminMenuRow
                  icon="MobileOutlined"
                  label="Phiên & thiết bị"
                  hint={profile.deviceCount === undefined ? undefined : `${profile.deviceCount} thiết bị`}
                  onPress={() => router.push(Routes.admin.devices)}
                />
                <AdminMenuRow
                  icon="SafetyCertificateOutlined"
                  label="Bảo mật & 2FA"
                  hint={profile.twoFactorMethod}
                  tile={{ background: Colors.successSoft, ink: Colors.success }}
                  onPress={() => router.push(Routes.admin.security)}
                />
                <AdminMenuRow
                  icon="HistoryOutlined"
                  label="Nhật ký của tôi"
                  hint={profile.actionsToday === undefined ? undefined : `${profile.actionsToday} thao tác hôm nay`}
                  tile={{ background: Colors.peachSoft, ink: Colors.peachInk }}
                  // ASSUMPTION [Inference]: opens AD-50 with its default filter, not filtered to this admin; AD-50 lists events of everyone.
                  // The generated route types list this index route as "/admin/logs/index" (as they do "/admin/index"), so
                  // the real URL "/admin/logs" needs the cast.
                  onPress={() => router.push('/admin/logs' as Href)}
                />
                {/* ASSUMPTION [Inference]: AD-70 draws three menu rows and the sign-out row. This row is the agent's: the design shows no
                    way to reach AD-40 to AD-66. Needs designer sign-off: the label and the place of the row. */}
                <AdminMenuRow icon="SettingOutlined" label="Cấu hình & tuân thủ" onPress={() => router.push(Routes.admin.config())} />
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
