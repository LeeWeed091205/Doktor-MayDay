import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { validateDoctorDraft, type DoctorDraftErrors } from '@/admin/logic/validate-account';
import { checkDoctorDraftConflicts, EMPTY_DOCTOR_DRAFT, type DoctorDraft } from '@/admin/api/users';
import { DoctorForm, DoctorFormFooter } from '@/admin/components/doctor-form';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AlertBanner } from '@/shared/components/ui/alert-banner';

/**
 * AD-22 "Thêm bác sĩ", step 1/2. "Tiếp tục" checks the seven fields, then the e-mail and user name against the existing accounts,
 * and only then opens step 2 (the permission matrix, admin-manage-03) with the draft as route params.
 */
export default function AdminDoctorNewScreen() {
  const router = useRouter();
  const [draft, setDraft] = useState<DoctorDraft>(EMPTY_DOCTOR_DRAFT);
  const [errors, setErrors] = useState<DoctorDraftErrors>({});
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);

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

  async function next() {
    const found = validateDoctorDraft(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    setChecking(true);
    setCheckFailed(false);
    try {
      const conflicts = await checkDoctorDraftConflicts(draft);
      if (conflicts.email || conflicts.username) {
        setErrors(conflicts);
        return;
      }
      router.push({ pathname: '/admin/accounts/permissions', params: { ...draft } });
    } catch {
      setCheckFailed(true);
    } finally {
      setChecking(false);
    }
  }

  return (
    <AuthBackground>
      <AdminScreenHeader title="Thêm bác sĩ" subtitle="Bước 1/2 · Thông tin" onBack={() => router.back()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {/* Needs designer sign-off: AD-22 draws no failed check; this sentence is the agent's wording. */}
          {checkFailed ? <AlertBanner level={2} title="Không thể kiểm tra tài khoản. Thử lại." /> : null}
          <DoctorForm mode="create" value={draft} onChange={change} errors={errors} />
        </ScrollView>
        <DoctorFormFooter
          submitLabel="Tiếp tục"
          loading={checking}
          onCancel={() => router.back()}
          onSubmit={() => {
            void next();
          }}
        />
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
