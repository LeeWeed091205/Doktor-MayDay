import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { listRoles } from '@/admin/api/users';
import { RoleRow } from '@/admin/components/role-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { Button } from '@/shared/components/ui/button';

/** AD-27 "Vai trò": the six roles with their head count; a row opens the permission matrix of that role (AD-28). */
export default function AdminRolesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(listRoles);
  const roles = resource.state.kind === 'ready' ? resource.state.data : undefined;

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Vai trò"
        subtitle={roles && roles.length > 0 ? `${roles.length} vai trò` : undefined}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: AD-27 draws no empty or error state; both titles are the agent's wording. */}
        <AdminResourceView
          resource={resource}
          isEmpty={(data) => data.length === 0}
          emptyTitle="Chưa có vai trò"
          errorTitle="Không tải được vai trò">
          {(data) =>
            data.map((role) => (
              <RoleRow
                key={role.id}
                role={role}
                onPress={() => router.push({ pathname: '/admin/roles/[id]', params: { id: role.id } })}
              />
            ))
          }
        </AdminResourceView>
      </ScrollView>

      {/* ASSUMPTION: the design draws "Tạo vai trò mới" but no screen behind it, so the button is shown and turned off. */}
      <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
        <Button label="Tạo vai trò mới" shape="pill" disabled />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 16 between the rows.
  content: {
    gap: 16,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // Design: padding 12 24 8 transparent with no line, like the footer of AD-22.
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
