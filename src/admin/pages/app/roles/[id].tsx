import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { useEntityEditor } from '@/admin/logic/use-entity-editor';
import { deleteRole, roleFormValues, saveRole } from '@/admin/api/backend/roles';
import { EntityEditorSheets } from '@/admin/components/entity-form-sheet';
import { BUILT_IN_ROLE_FORM_FIELDS, ROLE_FORM_FIELDS } from '@/admin/logic/role-form';
import { getRolePermissions, saveRolePermissions, type RolePermissions } from '@/admin/api/users';
import { DoctorFormFooter } from '@/admin/components/doctor-form';
import { OperationStatus } from '@/admin/components/operation-status';
import { countChanges, grantedIds, PermissionChecklist, toggleId } from '@/admin/components/permission-matrix';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { getApiBaseUrl } from '@/shared/api/client';

/**
 * A7 "Quyền của vai trò" (task 2.1): the permissions of one role as checkboxes per group, edited in place. A row that differs
 * from the saved value is tinted; "Lưu thay đổi" asks for a reason (`AdminReasonSheet`), then sends the whole ticked set through
 * `useAdminOperation` and shows the AD-72 row.
 * ASSUMPTION [Inference]: leaving the screen with unsaved changes asks nothing; the SPEC draws no "bỏ thay đổi?" box.
 */
export default function AdminRolePermissionsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => getRolePermissions(id), [id]);
  const resource = useAdminResource(load);
  const { reload } = resource;
  const data = resource.state.kind === 'ready' ? resource.state.data : undefined;

  // The ticked ids, reset to the saved set whenever a load returns new data.
  const [source, setSource] = useState<RolePermissions>();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  if (data && data !== source) {
    setSource(data);
    setSelected(grantedIds(data.groups));
  }
  const changes = source ? countChanges(source.groups, selected) : 0;

  const [sheetOpen, setSheetOpen] = useState(false);
  // The reason the admin just typed; the operation reads it when it runs and when "Thử lại" runs it again.
  const reasonRef = useRef('');

  // Kept from the last load, so the title and the status row keep the role name while a reload shows the spinner.
  const roleName = source?.role.name ?? '';

  const operation = useAdminOperation(() => saveRolePermissions(id, [...selected], reasonRef.current));
  const running = operation.phase === 'running';

  // A save that works, at once or after "Thử lại", loads the saved set again.
  useEffect(() => {
    if (operation.phase === 'success') {
      reload();
    }
  }, [operation.phase, reload]);

  // Task 5.3: rename or delete the role (backend only). A built-in role keeps its code and cannot be deleted.
  const builtIn = source?.role.builtIn === true;
  const editor = useEntityEditor({
    empty: () => roleFormValues(source?.role),
    save: (values) => saveRole(values, id, builtIn),
    remove: deleteRole,
    onDone: (action) => (action === 'deleted' ? router.back() : reload()),
  });

  function confirm(reason: string) {
    reasonRef.current = reason;
    setSheetOpen(false);
    void operation.run();
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title={roleName || 'Quyền của vai trò'}
        subtitle="Quyền của vai trò · sửa trực tiếp"
        action={
          getApiBaseUrl() && source
            ? { icon: 'EditOutlined', label: 'Sửa vai trò', onPress: () => editor.openEdit(id, roleFormValues(source.role)) }
            : undefined
        }
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: A7 draws no load error; the title is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được quyền của vai trò">
          {(permissions) => (
            <PermissionChecklist
              groups={permissions.groups}
              selected={selected}
              disabled={running}
              emptyMessage={getApiBaseUrl() ? 'Máy chủ chưa có quyền nào (BE-7).' : 'Vai trò này chưa có dữ liệu mẫu.'}
              onToggle={(permissionId) => {
                if (operation.phase !== 'idle') {
                  operation.reset();
                }
                setSelected((current) => toggleId(current, permissionId));
              }}
            />
          )}
        </AdminResourceView>
      </ScrollView>

      {operation.phase !== 'idle' ? (
        <View style={styles.status}>
          <OperationStatus operation={operation} detail={`Lưu quyền ${roleName}`} />
        </View>
      ) : null}

      {changes > 0 ? (
        <DoctorFormFooter
          submitLabel="Lưu thay đổi"
          loading={running}
          onCancel={() => {
            if (source) {
              setSelected(grantedIds(source.groups));
            }
            operation.reset();
          }}
          onSubmit={() => setSheetOpen(true)}
        />
      ) : null}

      {/* Needs designer sign-off: A7 draws no sheet; the title is the agent's, the message is the design's closing note. */}
      <AdminReasonSheet
        visible={sheetOpen}
        title="Lưu thay đổi quyền?"
        message={`Lưu cần lý do và áp dụng ngay cho ${source?.role.memberCount ?? 0} người.`}
        confirmLabel="Lưu thay đổi"
        onConfirm={confirm}
        onCancel={() => setSheetOpen(false)}
      />

      <EntityEditorSheets
        editor={editor}
        fields={builtIn ? BUILT_IN_ROLE_FORM_FIELDS : ROLE_FORM_FIELDS}
        createTitle="Tạo vai trò mới"
        editTitle={builtIn ? 'Sửa vai trò gốc' : 'Sửa vai trò'}
        deleteTitle={builtIn ? undefined : `Xoá vai trò ${roleName}?`}
        deleteMessage="Vai trò đang có tài khoản dùng thì không xoá được."
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 14.
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  status: {
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
});
