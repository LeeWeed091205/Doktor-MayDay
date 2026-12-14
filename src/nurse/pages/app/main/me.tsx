import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getNurseProfile } from '@/nurse/api/records';
import { AdminMenuRow } from '@/admin/components/admin-menu-row';
import { AdminProfileCard } from '@/admin/components/admin-profile-card';
import { DetailField } from '@/admin/components/detail-field';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { clearSession } from '@/shared/auth/session';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { Colors } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/** Nurse tab "Cá nhân": the name, phone and branch the backend knows (`GET /profile/*`), like the admin one (AD-70), and sign out. */
export default function NurseMeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(getNurseProfile);

  async function handleSignOut() {
    await clearSession();
    router.replace('/login');
  }

  const signOutRow = <AdminMenuRow icon="LogoutOutlined" label="Đăng xuất" destructive onPress={handleSignOut} />;

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được hồ sơ">
          {(profile) => (
            <>
              <AdminProfileCard profile={{ name: profile.name, roleLabel: 'Điều dưỡng', username: profile.contact, unit: '' }} />
              <View style={styles.card}>
                <DetailField label="Chi nhánh" value={profile.branch} />
              </View>
              <View>
                <AdminMenuRow icon="EditOutlined" label="Sửa thông tin cá nhân" onPress={() => router.push(Routes.nurse.profilePerson())} />
                <AdminMenuRow icon="BankOutlined" label="Chi nhánh công tác" onPress={() => router.push(Routes.nurse.profileEmployee())} />
                {signOutRow}
              </View>
            </>
          )}
        </AdminResourceView>
        {/* If the profile cannot load, the nurse can still sign out. */}
        {resource.state.kind !== 'ready' ? signOutRow : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingHorizontal: 24, paddingBottom: 12 },
  card: { paddingVertical: 4, paddingHorizontal: 14, borderRadius: 14, backgroundColor: Colors.placeholderFill },
});
