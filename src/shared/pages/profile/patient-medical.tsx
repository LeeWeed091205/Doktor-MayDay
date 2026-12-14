import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DoctorFormFooter } from '@/admin/components/doctor-form';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminSelectField } from '@/admin/components/select-field';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import {
  OCCUPATION_OPTIONS,
  getPatientProfileRecord,
  labelOf,
  updatePatientProfileRecord,
  valueOf,
  type PatientProfileRecord,
  type UpdatePatientProfile,
} from '@/shared/api/profile';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { TextField } from '@/shared/components/ui/text-field';

/**
 * C1 "Thông tin hành chính y tế" of the window navigation, patient only (PROFILE_PATIENT_GET then PROFILE_PATIENT_PUT).
 * The rules are the backend's: `person_id` is required, the occupation is one of five values, the insurance number may not be
 * blank, the relative's phone has 10 digits. The window navigation also lists `citizen_id`; the local backend has no such field
 * (Swagger 2026-12-13), so it is not shown.
 */
export default function PatientMedicalScreen() {
  const router = useRouter();
  const resource = useAdminResource(getPatientProfileRecord);

  return (
    <AuthBackground>
      <AdminScreenHeader title="Thông tin hành chính y tế" onBack={() => router.back()} />
      <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được hồ sơ bệnh nhân">
        {(record) => <PatientForm record={record} onDone={() => router.back()} />}
      </AdminResourceView>
    </AuthBackground>
  );
}

type Draft = { occupation: string; ethnicity: string; insurance: string; validUntil: string; contact: string; contactPhone: string };

function draftOf(record: PatientProfileRecord): Draft {
  return {
    occupation: labelOf(OCCUPATION_OPTIONS, record.occupation ?? 'Khac'),
    ethnicity: record.ethnicity ?? '',
    insurance: record.health_insurance_number ?? '',
    validUntil: record.health_insurance_valid_until ?? '',
    contact: record.emergency_contact_name_and_address ?? '',
    contactPhone: record.emergency_contact_phone_number ?? '',
  };
}

function PatientForm({ record, onDone }: { record: PatientProfileRecord; onDone: () => void }) {
  const initial = draftOf(record);
  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  function validate(): boolean {
    const next: Partial<Record<keyof Draft, string>> = {};
    if (initial.insurance && !draft.insurance.trim()) next.insurance = 'Số thẻ BHYT không được để trống.';
    if (draft.validUntil.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(draft.validUntil.trim())) next.validUntil = 'Nhập theo dạng YYYY-MM-DD.';
    if (draft.contactPhone.trim() && !/^[0-9]{10}$/.test(draft.contactPhone.trim())) next.contactPhone = 'Số điện thoại gồm đúng 10 chữ số.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function save() {
    setFailure(null);
    if (!validate()) return;
    const request: UpdatePatientProfile = { person_id: record.person_id };
    if (draft.occupation !== initial.occupation) request.occupation = valueOf(OCCUPATION_OPTIONS, draft.occupation);
    if (draft.ethnicity.trim() !== initial.ethnicity) request.ethnicity = draft.ethnicity.trim();
    if (draft.insurance.trim() && draft.insurance.trim() !== initial.insurance) request.health_insurance_number = draft.insurance.trim();
    if (draft.validUntil.trim() !== initial.validUntil && draft.validUntil.trim()) request.health_insurance_valid_until = draft.validUntil.trim();
    if (draft.contact.trim() !== initial.contact) request.emergency_contact_name_and_address = draft.contact.trim();
    if (draft.contactPhone.trim() !== initial.contactPhone && draft.contactPhone.trim()) {
      request.emergency_contact_phone_number = draft.contactPhone.trim();
    }
    if (Object.keys(request).length === 1) {
      onDone();
      return;
    }
    setSaving(true);
    try {
      await updatePatientProfileRecord(request);
      onDone();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Không lưu được thông tin.');
    } finally {
      setSaving(false);
    }
  }

  const set = (key: keyof Draft) => (text: string) => setDraft((current) => ({ ...current, [key]: text }));

  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <AdminSelectField<string>
          label="Nghề nghiệp"
          value={draft.occupation}
          options={OCCUPATION_OPTIONS.map((option) => option.label)}
          onChange={set('occupation')}
        />
        <TextField label="Dân tộc" value={draft.ethnicity} onChangeText={set('ethnicity')} />
        <TextField label="Số thẻ BHYT" value={draft.insurance} onChangeText={set('insurance')} autoCapitalize="characters" error={errors.insurance} />
        <TextField
          label="BHYT có giá trị đến"
          value={draft.validUntil}
          onChangeText={set('validUntil')}
          placeholder="YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          error={errors.validUntil}
        />
        <TextField label="Người nhà: họ tên và địa chỉ" value={draft.contact} onChangeText={set('contact')} multiline />
        <TextField
          label="Người nhà: số điện thoại"
          value={draft.contactPhone}
          onChangeText={set('contactPhone')}
          keyboardType="phone-pad"
          error={errors.contactPhone}
        />
        {failure ? (
          <View accessibilityLiveRegion="polite">
            <ThemedText themeColor="error">{failure}</ThemedText>
          </View>
        ) : null}
      </ScrollView>
      <DoctorFormFooter submitLabel="Lưu" loading={saving} onCancel={onDone} onSubmit={save} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingTop: 6, paddingHorizontal: 24, paddingBottom: 16 },
});
