import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { listPermissionRows, updatePermission, type PermissionRow } from '@/admin/api/backend/roles';
import { fold } from '@/admin/api/users';
import { CatalogValueRow } from '@/admin/components/catalog-value-row';
import { EntityEditorSheets, type EntityFormField } from '@/admin/components/entity-form-sheet';
import { AdminInfoNote } from '@/admin/components/doctor-form';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminSearchField } from '@/admin/components/search-field';
import { AdminEmptyState, AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { useEntityEditor } from '@/admin/logic/use-entity-editor';
import { getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';

// A10 "Quyền hạn" (task 5.3). The permissions are defined in the backend's code: the admin only changes their group and their
// description, never adds or removes one. Backend only: the menu row is hidden without it.

const FIELDS: EntityFormField[] = [
  { key: 'code', label: 'Mã quyền', readOnly: true, autoCapitalize: 'none' },
  { key: 'group', label: 'Nhóm', placeholder: 'Ví dụ CLINICAL', autoCapitalize: 'characters' },
  { key: 'description', label: 'Mô tả', placeholder: 'Câu hiện trên màn quyền của vai trò', multiline: true },
];

function formValues(row: PermissionRow): Record<string, string> {
  return { code: row.code, group: row.group, description: row.description };
}

export default function AdminRbacPermissionsScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const resource = useAdminResource(listPermissionRows);
  const editor = useEntityEditor({
    empty: () => ({}),
    save: (values, id) => updatePermission(id ?? '', values),
    onDone: resource.reload,
  });

  if (!getApiBaseUrl()) {
    return (
      <AuthBackground>
        <AdminScreenHeader title="Danh sách quyền" onBack={() => router.back()} />
        <AdminEmptyState title="Cần kết nối máy chủ" message="Danh sách quyền chỉ có khi ứng dụng nối với backend." />
      </AuthBackground>
    );
  }

  const needle = fold(query.trim());

  return (
    <AuthBackground>
      <AdminScreenHeader title="Danh sách quyền" subtitle="Sửa nhóm và mô tả" onBack={() => router.back()} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <AdminSearchField value={query} onChangeText={setQuery} placeholder="Tìm mã, nhóm hoặc mô tả" />
        <AdminResourceView
          resource={resource}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle="Máy chủ chưa có quyền nào"
          emptyMessage="Quyền được khai báo trong code của backend (BE-7)."
          errorTitle="Không tải được danh sách quyền">
          {(rows) => {
            const shown =
              needle === ''
                ? rows
                : rows.filter((row) => fold(`${row.code} ${row.groupLabel} ${row.group} ${row.description}`).includes(needle));
            if (shown.length === 0) {
              return <AdminEmptyState title="Không có quyền phù hợp" />;
            }
            return (
              <View>
                {shown.map((row) => (
                  <CatalogValueRow
                    key={row.id}
                    value={{ label: row.description || row.code, code: `${row.code} · ${row.groupLabel}`, hidden: false }}
                    onPress={() => editor.openEdit(row.id, formValues(row))}
                  />
                ))}
              </View>
            );
          }}
        </AdminResourceView>
        <AdminInfoNote text="Gán quyền cho vai trò ở màn Vai trò. Ở đây chỉ đổi nhóm và mô tả hiển thị." />
      </ScrollView>

      <EntityEditorSheets editor={editor} fields={FIELDS} createTitle="Sửa quyền" editTitle="Sửa quyền" />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
});
