import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { logAdminEvent } from '@/admin/api/audit';
import { deleteBranch, getBranch, listClinics, type Branch, type Clinic } from '@/admin/api/backend/topology';
import { AdminMenuRow } from '@/admin/components/admin-menu-row';
import { BackendResourceView, backendErrorMessage } from '@/admin/components/backend-resource-view';
import { DetailCard, DetailField } from '@/admin/components/detail-field';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { AlertBanner } from '@/shared/components/ui/alert-banner';
import { Button } from '@/shared/components/ui/button';
import { Routes } from '@/routes';

type BranchDetail = { branch: Branch; clinics: Clinic[] };

async function loadBranchDetail(id: string): Promise<BranchDetail> {
  const [branch, clinics] = await Promise.all([getBranch(id), listClinics(id)]);
  return { branch, clinics };
}

/**
 * A8 and A9 (task 5.1): one branch, its clinics and the actions on it. A clinic row opens the clinic form; "Thêm phòng khám"
 * adds one. Deleting asks for a reason (`AdminReasonSheet`); the backend refuses a branch still in use with
 * `BRANCH_HAS_DEPENDENCIES`, whose sentence is shown in the sheet.
 */
export default function AdminBranchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const resource = useAdminResource(() => loadBranchDetail(id));
  const { reload } = resource;
  const firstFocus = useRef(true);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();

  // Back from the edit form or a clinic: the branch or its clinics may have changed.
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );

  const detail = resource.state.kind === 'ready' ? resource.state.data : undefined;

  async function confirmDelete(reason: string) {
    if (!detail) {
      return;
    }
    setBusy(true);
    setDeleteError(undefined);
    try {
      await deleteBranch(id);
      logAdminEvent({ action: 'Xoá', target: `Chi nhánh ${detail.branch.name}`, reason });
      setDeleting(false);
      router.back();
    } catch (error) {
      setDeleteError(backendErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title={detail?.branch.name ?? 'Chi nhánh'}
        subtitle={detail ? `${detail.clinics.length} phòng khám` : undefined}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <BackendResourceView resource={resource} emptyTitle="Không có chi nhánh" errorTitle="Không tải được chi nhánh">
          {({ branch, clinics }) => (
            <>
              <DetailCard>
                <DetailField label="Địa chỉ" value={branch.address || '—'} />
                <DetailField label="Số điện thoại" value={branch.phone || '—'} />
                <DetailField label="Trạng thái" value={branch.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'} />
              </DetailCard>
              <Button
                label="Sửa chi nhánh"
                shape="pill"
                variant="secondary"
                onPress={() => router.push(Routes.admin.editBranch(branch.id))}
              />

              <View>
                <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
                  PHÒNG KHÁM
                </ThemedText>
                {clinics.length === 0 ? (
                  <ThemedText themeColor="textSecondary" style={styles.empty}>
                    Chi nhánh này chưa có phòng khám.
                  </ThemedText>
                ) : (
                  clinics.map((clinic) => (
                    <AdminMenuRow
                      key={clinic.id}
                      icon="MedicineBoxOutlined"
                      label={clinic.name}
                      onPress={() => router.push(Routes.admin.clinic(clinic.id))}
                    />
                  ))
                )}
              </View>

              <Button
                label="Xoá chi nhánh"
                shape="pill"
                variant="destructive"
                onPress={() => {
                  setDeleteError(undefined);
                  setDeleting(true);
                }}
              />
            </>
          )}
        </BackendResourceView>
      </ScrollView>

      {detail ? (
        <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
          <Button label="Thêm phòng khám" shape="pill" onPress={() => router.push(Routes.admin.newClinic(id))} />
        </View>
      ) : null}

      <AdminReasonSheet
        visible={deleting}
        title="Xoá chi nhánh?"
        message={detail ? `Chi nhánh "${detail.branch.name}" sẽ bị xoá. Không xoá được chi nhánh còn phòng khám hoặc nhân viên.` : undefined}
        extra={deleteError ? <AlertBanner level={2} title="Không xoá được chi nhánh" message={deleteError} /> : undefined}
        confirmLabel="Xoá chi nhánh"
        destructive
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(false)}
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  group: {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  empty: {
    paddingVertical: 12,
    fontSize: 14,
    lineHeight: 21,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
