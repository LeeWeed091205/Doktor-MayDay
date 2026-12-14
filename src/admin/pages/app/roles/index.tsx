import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { useEntityEditor } from '@/admin/logic/use-entity-editor';
import { roleFormValues, saveRole } from '@/admin/api/backend/roles';
import { listRoles } from '@/admin/api/users';
import { EntityEditorSheets } from '@/admin/components/entity-form-sheet';
import { ROLE_FORM_FIELDS } from '@/admin/logic/role-form';
import { RoleRow } from '@/admin/components/role-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { Button } from '@/shared/components/ui/button';
import { getApiBaseUrl } from '@/shared/api/client';

/** AD-27 "Vai trò": the roles with their head count; a row opens the permissions of that role (A7). */
export default function AdminRolesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(listRoles);
  const roles = resource.state.kind === 'ready' ? resource.state.data : undefined;
  const live = Boolean(getApiBaseUrl());
  const editor = useEntityEditor({
    empty: () => roleFormValues(),
    save: (values) => saveRole(values),
    onDone: resource.reload,
  });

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

      {/* The mock has no role form, so its button stays off; with the backend it opens the form of task 5.3. */}
      <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
        <Button label="Tạo vai trò mới" shape="pill" disabled={!live} onPress={() => editor.openCreate()} />
      </View>

      <EntityEditorSheets editor={editor} fields={ROLE_FORM_FIELDS} createTitle="Tạo vai trò mới" editTitle="Sửa vai trò" />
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
