import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { logAdminEvent } from '@/admin/api/audit';
import { createClinic, deleteClinic, getClinic, updateClinic, type Clinic } from '@/admin/api/backend/topology';
import { BackendResourceView, backendErrorMessage } from '@/admin/components/backend-resource-view';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AlertBanner } from '@/shared/components/ui/alert-banner';
import { Button } from '@/shared/components/ui/button';
import { TextField } from '@/shared/components/ui/text-field';

// Limit of the backend (CreateClinicRequest, UpdateClinicRequest).
const NAME_MAX = 150;

type ClinicFormProps =
  | { mode: 'new'; branchId: string }
  | { mode: 'edit'; clinic: Clinic };

/**
 * A9: the name of a clinic. A name already used in the branch (`CLINIC_NAME_ALREADY_EXISTS`) is shown on the field, other
 * errors above the button. Editing also offers delete, refused by the backend while the clinic has exam sessions.
 */
function ClinicForm(props: ClinicFormProps) {
  const router = useRouter();
  const clinic = props.mode === 'edit' ? props.clinic : undefined;
  const [name, setName] = useState(clinic?.name ?? '');
  const [nameError, setNameError] = useState<string>();
  const [saveError, setSaveError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();

  async function save() {
    const trimmed = name.trim();
    if (trimmed === '') {
      setNameError('Nhập tên phòng khám.');
      return;
    }
    if (busy) {
      return;
    }
    setBusy(true);
    setSaveError(undefined);
    try {
      const saved = props.mode === 'edit' ? await updateClinic(props.clinic.id, trimmed) : await createClinic(props.branchId, trimmed);
      logAdminEvent({ action: props.mode === 'edit' ? 'Sửa' : 'Tạo', target: `Phòng khám ${saved.name}` });
      router.back();
    } catch (error) {
      if (error instanceof ApiError && error.errorKey === 'CLINIC_NAME_ALREADY_EXISTS') {
        setNameError(error.message);
      } else {
        setSaveError(backendErrorMessage(error));
      }
      setBusy(false);
    }
  }

  async function confirmDelete(reason: string) {
    if (!clinic) {
      return;
    }
    setBusy(true);
    setDeleteError(undefined);
    try {
      await deleteClinic(clinic.id);
      logAdminEvent({ action: 'Xoá', target: `Phòng khám ${clinic.name}`, reason });
      setDeleting(false);
      router.back();
    } catch (error) {
      setDeleteError(backendErrorMessage(error));
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <TextField
          label="Tên phòng khám"
          placeholder="Ví dụ: Phòng khám Da liễu 1"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setNameError(undefined);
          }}
          error={nameError}
          maxLength={NAME_MAX}
          editable={!busy}
          returnKeyType="done"
          onSubmitEditing={save}
        />
        {saveError ? <AlertBanner level={2} title="Không lưu được phòng khám" message={saveError} /> : null}
        <Button
          label={clinic ? 'Lưu thay đổi' : 'Thêm phòng khám'}
          shape="pill"
          loading={busy && !deleting}
          disabled={busy}
          onPress={save}
        />
        {clinic ? (
          <Button
            label="Xoá phòng khám"
            shape="pill"
            variant="destructive"
            disabled={busy}
            onPress={() => {
              setDeleteError(undefined);
              setDeleting(true);
            }}
          />
        ) : null}
      </ScrollView>

      <AdminReasonSheet
        visible={deleting}
        title="Xoá phòng khám?"
        message={clinic ? `Phòng khám "${clinic.name}" sẽ bị xoá. Không xoá được phòng khám đang có phiên khám.` : undefined}
        extra={deleteError ? <AlertBanner level={2} title="Không xoá được phòng khám" message={deleteError} /> : undefined}
        confirmLabel="Xoá phòng khám"
        destructive
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(false)}
      />
    </KeyboardAvoidingView>
  );
}

/** A9: a new clinic in a branch (`/admin/branches/[id]/clinics/new`, `id` is the branch). */
export function AdminNewClinicScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <AuthBackground>
      <AdminScreenHeader title="Thêm phòng khám" onBack={() => router.back()} />
      <ClinicForm mode="new" branchId={id} />
    </AuthBackground>
  );
}

/** A9: rename or delete a clinic (`/admin/clinics/[id]`). */
export function AdminClinicScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const resource = useAdminResource(() => getClinic(id));

  return (
    <AuthBackground>
      <AdminScreenHeader title="Phòng khám" onBack={() => router.back()} />
      <BackendResourceView resource={resource} emptyTitle="Không có phòng khám" errorTitle="Không tải được phòng khám">
        {(clinic) => <ClinicForm mode="edit" clinic={clinic} />}
      </BackendResourceView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 16,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
});
