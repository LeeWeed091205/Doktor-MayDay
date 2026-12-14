import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { emptyPersonValues, GENDER_OPTIONS, listPersons, savePerson } from '@/admin/api/backend/people';
import { EntityEditorSheets, type EntityFormField } from '@/admin/components/entity-form-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminSearchField } from '@/admin/components/search-field';
import { AdminEmptyState, AdminResourceView } from '@/admin/components/states';
import { UserRow } from '@/admin/components/user-row';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { useEntityEditor } from '@/admin/logic/use-entity-editor';
import { useSearchReload } from '@/admin/logic/use-search-reload';
import { getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';

// A2 "Người" (task 5.2): the base record of everyone (staff, patients). Backend only: the menu row is hidden without it.

function personFields(editing: boolean, birthYear: string): EntityFormField[] {
  const fields: EntityFormField[] = [
    { key: 'name', label: 'Họ và tên', autoCapitalize: 'words' },
    { key: 'phone', label: 'Số điện thoại', keyboardType: 'phone-pad', placeholder: '0912345678' },
  ];
  // The update API has no CCCD: it can only be given when the person is created.
  if (!editing) {
    fields.push({ key: 'citizenId', label: 'CCCD', keyboardType: 'number-pad' });
  }
  fields.push(
    {
      key: 'birthDate',
      label: 'Ngày sinh (YYYY-MM-DD)',
      // The backend returns the year only: a blank field keeps the saved date.
      placeholder: editing && birthYear ? `Đã lưu năm ${birthYear} · để trống thì giữ nguyên` : '1990-05-21',
      keyboardType: 'numbers-and-punctuation',
    },
    { key: 'gender', label: 'Giới tính', kind: 'select', options: GENDER_OPTIONS },
    { key: 'province', label: 'Tỉnh / thành phố' },
    { key: 'ward', label: 'Phường / xã' },
    { key: 'street', label: 'Số nhà, đường' },
  );
  return fields;
}

export default function AdminPersonsScreen() {
  const router = useRouter();
  const reloadRef = useRef<() => void>(() => undefined);
  const search = useSearchReload(() => reloadRef.current());
  const resource = useAdminResource(() => listPersons(search.query));
  useEffect(() => {
    reloadRef.current = resource.reload;
  }, [resource.reload]);
  const editor = useEntityEditor({ empty: emptyPersonValues, save: savePerson, onDone: resource.reload });
  const editing = editor.editingId !== undefined;

  if (!getApiBaseUrl()) {
    return (
      <AuthBackground>
        <AdminScreenHeader title="Người" onBack={() => router.back()} />
        <AdminEmptyState title="Cần kết nối máy chủ" message="Danh sách Người chỉ có khi ứng dụng nối với backend." />
      </AuthBackground>
    );
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Người"
        subtitle="Thông tin cá nhân gốc"
        action={{ icon: 'PlusOutlined', label: 'Thêm người', onPress: () => editor.openCreate() }}
        onBack={() => router.back()}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <AdminSearchField value={search.text} onChangeText={search.setText} placeholder="Tìm tên hoặc SĐT" />
        <AdminResourceView
          resource={resource}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle="Không có người phù hợp"
          errorTitle="Không tải được danh sách">
          {(rows) => (
            <View>
              {rows.map((row) => (
                <UserRow
                  key={row.id}
                  avatarInitials={row.initials}
                  title={row.title}
                  subtitle={row.subtitle}
                  onPress={() => editor.openEdit(row.id, row.values)}
                />
              ))}
            </View>
          )}
        </AdminResourceView>
      </ScrollView>

      <EntityEditorSheets
        editor={editor}
        fields={personFields(editing, editor.values.birthYear ?? '')}
        createTitle="Thêm người"
        editTitle="Sửa thông tin người"
      />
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
