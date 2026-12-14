import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { createDoctor, getRolePermissions, roleIdForLabel, type DoctorDraft, type RolePermissions } from '@/admin/api/users';
import { DoctorFormFooter } from '@/admin/components/doctor-form';
import { OperationStatus } from '@/admin/components/operation-status';
import { grantedIds, PermissionChecklist, toggleId } from '@/admin/components/permission-matrix';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { getApiBaseUrl } from '@/shared/api/client';

const DRAFT_KEYS: (keyof DoctorDraft)[] = ['fullName', 'username', 'unit', 'specialty', 'email', 'phone', 'role'];

/**
 * AD-22 "Thêm bác sĩ", step 2/2: the permission matrix of the role chosen in step 1. "Tạo tài khoản" asks for a reason, then
 * creates the doctor through `useAdminOperation`. The design remark "Bước 2 là phân quyền chi tiết theo permission matrix
 * (AD-28)." sits outside the phone frame, so it is not drawn.
 * ASSUMPTION [Inference]: the changes made here apply to the new account only, not to the role.
 */
export default function AdminDoctorPermissionsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Record<keyof DoctorDraft, string>>();
  // Step 1 passes all seven fields; without them (a deep link) the screen goes back to step 1.
  const hasDraft = DRAFT_KEYS.every((key) => typeof params[key] === 'string' && params[key] !== '');
  const draft: DoctorDraft = {
    fullName: params.fullName ?? '',
    username: params.username ?? '',
    unit: params.unit ?? '',
    specialty: params.specialty ?? '',
    email: params.email ?? '',
    phone: params.phone ?? '',
    role: params.role ?? '',
  };

  // Not loaded with the backend: the screen redirects below.
  const load = useCallback(
    (): Promise<RolePermissions> =>
      getApiBaseUrl() ? new Promise(() => undefined) : getRolePermissions(roleIdForLabel(draft.role)),
    [draft.role],
  );
  const resource = useAdminResource(load);
  const data = resource.state.kind === 'ready' ? resource.state.data : undefined;

  // The ticked ids start as the role's saved set. They are only shown: the mock keeps no per-account permissions.
  const [source, setSource] = useState<RolePermissions>();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  if (data && data !== source) {
    setSource(data);
    setSelected(grantedIds(data.groups));
  }
  const [sheetOpen, setSheetOpen] = useState(false);
  // The reason the admin just typed; the operation reads it when it runs and when "Thử lại" runs it again.
  const reasonRef = useRef('');

  const operation = useAdminOperation(() => createDoctor(draft, { reason: reasonRef.current }));
  const running = operation.phase === 'running';

  // A create that works, at once or after "Thử lại", goes to the doctor list, which now has the new account.
  useEffect(() => {
    if (operation.phase === 'success') {
      router.replace('/admin/users');
    }
  }, [operation.phase, router]);

  // With the backend there is no step 2 (task 2.4): permissions belong to the role, so a deep link goes back to the form.
  if (!hasDraft || getApiBaseUrl()) {
    return <Redirect href="/admin/accounts/new" />;
  }

  function confirm(reason: string) {
    reasonRef.current = reason;
    setSheetOpen(false);
    void operation.run();
  }

  return (
    <AuthBackground>
      {/* "Bước 2/2 · Phân quyền" is the agent's wording, after "Bước 1/2 · Thông tin" (Needs designer sign-off). */}
      <AdminScreenHeader title="Thêm bác sĩ" subtitle="Bước 2/2 · Phân quyền" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: step 2 draws no load error; the title is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được quyền của vai trò">
          {(permissions) => (
            <PermissionChecklist
              groups={permissions.groups}
              selected={selected}
              disabled={running}
              emptyMessage="Vai trò này chưa có dữ liệu mẫu."
              onToggle={(permissionId) => setSelected((current) => toggleId(current, permissionId))}
            />
          )}
        </AdminResourceView>
      </ScrollView>

      {operation.phase !== 'idle' ? (
        <View style={styles.status}>
          <OperationStatus operation={operation} detail={`Tạo tài khoản ${draft.username}`} />
        </View>
      ) : null}

      <DoctorFormFooter
        submitLabel="Tạo tài khoản"
        cancelLabel="Quay lại"
        loading={running}
        onCancel={() => router.back()}
        onSubmit={() => setSheetOpen(true)}
      />

      {/* Needs designer sign-off: step 2 draws no sheet; the title and message are the agent's wording. */}
      <AdminReasonSheet
        visible={sheetOpen}
        title={`Tạo tài khoản ${draft.fullName}?`}
        confirmLabel="Tạo tài khoản"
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
