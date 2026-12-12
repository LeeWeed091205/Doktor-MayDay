import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { getPermissionMatrix, savePermissionChanges, type PermissionChange, type RoleId } from '@/admin/api/users';
import { DoctorFormFooter } from '@/admin/components/doctor-form';
import { OperationStatus } from '@/admin/components/operation-status';
import { PermissionMatrix, toggleChange } from '@/admin/components/permission-matrix';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';

/**
 * AD-28 "Ma trận quyền": the permissions of one role, edited in place. A flipped cell is a change that is not saved; "Lưu thay đổi"
 * asks for a reason (`AdminReasonSheet`), then saves through `useAdminOperation` and shows the AD-72 row. The design remark
 * "Hàng tô nền là thay đổi chưa lưu." sits outside the phone frame, so it is not drawn.
 * ASSUMPTION [Inference]: leaving the screen with unsaved changes asks nothing; the SPEC draws no "bỏ thay đổi?" box.
 */
export default function AdminRolePermissionsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: RoleId }>();
  const load = useCallback(() => getPermissionMatrix(id), [id]);
  const resource = useAdminResource(load);
  const { reload } = resource;
  const data = resource.state.kind === 'ready' ? resource.state.data : undefined;

  const [changes, setChanges] = useState<PermissionChange[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  // The reason the admin just typed; the operation reads it when it runs and when "Thử lại" runs it again.
  const reasonRef = useRef('');

  // Kept from the last load, so the title and the status row keep the role name while a reload shows the spinner.
  const [roleName, setRoleName] = useState('');
  if (data && data.role.name !== roleName) {
    setRoleName(data.role.name);
  }

  const operation = useAdminOperation(() => savePermissionChanges(id, changes, reasonRef.current));
  const running = operation.phase === 'running';

  // A save that works, at once or after "Thử lại", clears the changes and loads the saved matrix. The next flip of a cell
  // resets the operation, so the status row of an old save does not clear the new changes.
  if (operation.phase === 'success' && changes.length > 0) {
    setChanges([]);
  }
  useEffect(() => {
    if (operation.phase === 'success') {
      reload();
    }
  }, [operation.phase, reload]);

  function confirm(reason: string) {
    reasonRef.current = reason;
    setSheetOpen(false);
    void operation.run();
  }

  return (
    <AuthBackground>
      <AdminScreenHeader title={roleName || 'Ma trận quyền'} subtitle="Ma trận quyền · sửa trực tiếp" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: AD-28 draws no load error; the title is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được ma trận quyền">
          {(matrix) => (
            <PermissionMatrix
              groups={matrix.groups}
              changes={changes}
              disabled={running}
              onToggle={(change) => {
                if (operation.phase !== 'idle') {
                  operation.reset();
                }
                setChanges((current) => toggleChange(matrix.groups, current, change));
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

      {changes.length > 0 ? (
        <DoctorFormFooter
          submitLabel="Lưu thay đổi"
          loading={running}
          onCancel={() => {
            setChanges([]);
            operation.reset();
          }}
          onSubmit={() => setSheetOpen(true)}
        />
      ) : null}

      {/* Needs designer sign-off: AD-28 draws no sheet; the title is the agent's, the message is the design's closing note. */}
      <AdminReasonSheet
        visible={sheetOpen}
        title="Lưu thay đổi quyền?"
        message={`Lưu cần lý do và áp dụng ngay cho ${data?.role.memberCount ?? 0} người.`}
        confirmLabel="Lưu thay đổi"
        onConfirm={confirm}
        onCancel={() => setSheetOpen(false)}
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
