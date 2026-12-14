import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { validateDoctorDraft, type DoctorDraftErrors } from '@/admin/logic/validate-account';
import { checkDoctorDraftConflicts, getDoctorDraft, updateDoctor, type DoctorDraft } from '@/admin/api/users';
import { getAccountFormOptions } from '@/admin/api/backend/accounts';
import { AdminFieldError } from '@/admin/api/backend/errors';
import { getApiBaseUrl } from '@/shared/api/client';
import { DoctorForm, DoctorFormFooter } from '@/admin/components/doctor-form';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';

type FormOptions = { units: string[]; roles: string[] };

function EditDoctorForm({ id, initial, options }: { id: string; initial: DoctorDraft; options?: FormOptions }) {
  const router = useRouter();
  const [draft, setDraft] = useState<DoctorDraft>(initial);
  const [errors, setErrors] = useState<DoctorDraftErrors>({});
  const [checking, setChecking] = useState(false);
  // A taken phone or user name comes back from the backend as a field error: show it under the field too.
  const operation = useAdminOperation(async () => {
    try {
      await updateDoctor(id, draft);
    } catch (error) {
      if (error instanceof AdminFieldError) {
        setErrors(error.fields as DoctorDraftErrors);
      }
      throw error;
    }
  });

  function change(next: DoctorDraft) {
    // An error goes away as soon as its field is edited.
    setErrors((current) => {
      const kept: DoctorDraftErrors = {};
      for (const key of Object.keys(current) as (keyof DoctorDraft)[]) {
        if (next[key] === draft[key]) {
          kept[key] = current[key];
        }
      }
      return kept;
    });
    setDraft(next);
  }

  async function save() {
    const found = validateDoctorDraft(draft, { live: Boolean(options), initialUsername: initial.username });
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    setChecking(true);
    try {
      const conflicts = await checkDoctorDraftConflicts(draft, id);
      if (conflicts.email || conflicts.username) {
        setErrors(conflicts);
        return;
      }
    } catch {
      // The check failed like any request: the save below fails the same way and shows "Lỗi — Thử lại".
    } finally {
      setChecking(false);
    }

    if (await operation.run()) {
      router.back();
    }
  }

  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <DoctorForm mode="edit" value={draft} onChange={change} errors={errors} live={options} />
        <OperationStatus operation={operation} detail={`Sửa tài khoản ${draft.username}`} />
      </ScrollView>
      <DoctorFormFooter
        submitLabel="Lưu"
        loading={checking || operation.phase === 'running'}
        onCancel={() => router.back()}
        onSubmit={() => {
          void save();
        }}
      />
    </>
  );
}

/**
 * AD-22 in edit mode. ASSUMPTION [Inference]: the SPEC draws only "Thêm bác sĩ", so editing reuses the same form with the title
 * "Sửa bác sĩ", the line "Thông tin" and one "Lưu" button in place of "Tiếp tục": there is no step 2 here. Needs designer sign-off.
 */
export default function AdminDoctorEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  // With the backend the form also needs its branches and roles; both load before the form shows.
  const load = useCallback(async () => {
    const [initial, options] = await Promise.all([
      getDoctorDraft(id),
      getApiBaseUrl() ? getAccountFormOptions() : Promise.resolve(undefined),
    ]);
    return { initial, options };
  }, [id]);
  const resource = useAdminResource(load);

  return (
    <AuthBackground>
      <AdminScreenHeader title="Sửa bác sĩ" subtitle="Thông tin" onBack={() => router.back()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        {/* Needs designer sign-off: no design for a load error here; the title is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được tài khoản">
          {({ initial, options }) => <EditDoctorForm id={id} initial={initial} options={options} />}
        </AdminResourceView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  // Design: padding 6 24 16, gap 14.
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
});
