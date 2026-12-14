import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { listBranchChoices, listStaff, saveStaff, type BranchChoice } from '@/admin/api/backend/people';
import { EntityEditorSheets, type EntityFormField } from '@/admin/components/entity-form-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminSearchField } from '@/admin/components/search-field';
import { AdminSelectField } from '@/admin/components/select-field';
import { AdminEmptyState, AdminResourceView } from '@/admin/components/states';
import { UserRow } from '@/admin/components/user-row';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { useEntityEditor } from '@/admin/logic/use-entity-editor';
import { useSearchReload } from '@/admin/logic/use-search-reload';
import { getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';

// A5 "Nhân viên" (task 5.2): the people who work at a branch. A staff member is added by the phone of an existing person and
// edited only by moving them to another branch. Backend only: the menu row is hidden without it.

const ALL_BRANCHES = 'Tất cả chi nhánh';

export default function AdminStaffScreen() {
  const router = useRouter();
  const [branchName, setBranchName] = useState(ALL_BRANCHES);
  const [branches, setBranches] = useState<BranchChoice[]>([]);
  const branchesRef = useRef<BranchChoice[]>([]);
  const reloadRef = useRef<() => void>(() => undefined);
  const search = useSearchReload(() => reloadRef.current());
  const branchId = branches.find((item) => item.name === branchName)?.id;
  const resource = useAdminResource(() => listStaff(search.query, branchId));
  const { reload } = resource;

  useEffect(() => {
    reloadRef.current = reload;
  }, [reload]);

  // The branch choices of the filter and the form. A failed load leaves only "Tất cả chi nhánh"; the list still loads.
  useEffect(() => {
    if (!getApiBaseUrl()) {
      return;
    }
    let active = true;
    listBranchChoices()
      .then((items) => {
        if (active) {
          branchesRef.current = items;
          setBranches(items);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // A new branch filter loads the list again (the load function reads the new branch after the render).
  const shownBranch = useRef(branchName);
  useEffect(() => {
    if (shownBranch.current !== branchName) {
      shownBranch.current = branchName;
      reload();
    }
  }, [branchName, reload]);

  const editor = useEntityEditor({
    empty: () => ({ phone: '', branch: branchesRef.current[0]?.name ?? '' }),
    save: (values, personId) => saveStaff(values, branchesRef.current, personId),
    onDone: reload,
  });
  const editing = editor.editingId !== undefined;
  const branchNames = branches.map((item) => item.name);
  const fields: EntityFormField[] = [
    {
      key: 'phone',
      label: 'Số điện thoại của người',
      keyboardType: 'phone-pad',
      placeholder: 'Người phải có sẵn ở màn Người',
      readOnly: editing,
    },
    { key: 'branch', label: 'Chi nhánh', kind: 'select', options: branchNames },
  ];

  if (!getApiBaseUrl()) {
    return (
      <AuthBackground>
        <AdminScreenHeader title="Nhân viên" onBack={() => router.back()} />
        <AdminEmptyState title="Cần kết nối máy chủ" message="Danh sách nhân viên chỉ có khi ứng dụng nối với backend." />
      </AuthBackground>
    );
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Nhân viên"
        subtitle="Người làm việc tại chi nhánh"
        action={{ icon: 'PlusOutlined', label: 'Thêm nhân viên', onPress: () => editor.openCreate() }}
        onBack={() => router.back()}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <AdminSearchField value={search.text} onChangeText={search.setText} placeholder="Tìm tên hoặc SĐT" />
        <AdminSelectField<string>
          label="Chi nhánh"
          value={branchName}
          options={[ALL_BRANCHES, ...branchNames]}
          onChange={setBranchName}
        />
        <AdminResourceView
          resource={resource}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle="Không có nhân viên phù hợp"
          errorTitle="Không tải được danh sách">
          {(rows) => (
            <View>
              {rows.map((row) => (
                <UserRow
                  key={row.id}
                  avatarInitials={row.initials}
                  avatarTone="peach"
                  title={row.title}
                  subtitle={row.subtitle}
                  onPress={() => editor.openEdit(row.id, row.values)}
                />
              ))}
            </View>
          )}
        </AdminResourceView>
      </ScrollView>

      <EntityEditorSheets editor={editor} fields={fields} createTitle="Thêm nhân viên" editTitle="Đổi chi nhánh" />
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
