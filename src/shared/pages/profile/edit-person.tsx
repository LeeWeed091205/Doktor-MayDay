import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DoctorFormFooter } from '@/admin/components/doctor-form';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminSelectField } from '@/admin/components/select-field';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import {
  GENDER_OPTIONS,
  getPersonProfile,
  labelOf,
  updatePersonProfile,
  valueOf,
  type PersonProfile,
  type UpdatePersonProfile,
} from '@/shared/api/profile';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { TextField } from '@/shared/components/ui/text-field';

/**
 * C1 "Sửa thông tin cá nhân" of the window navigation (PROFILE_PERSON_GET then PROFILE_PERSON_PUT), shared by every role.
 * The rules are the backend's: phone of 10 digits, gender "Nam" or "Nu", a birth date in the past, at least one field sent.
 * The backend returns only the birth year, so the date field starts empty and is sent only when it is filled.
 */
export default function EditPersonScreen() {
  const router = useRouter();
  const resource = useAdminResource(getPersonProfile);

  return (
    <AuthBackground>
      <AdminScreenHeader title="Thông tin cá nhân" onBack={() => router.back()} />
      <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được thông tin cá nhân">
        {(person) => <PersonForm person={person} onDone={() => router.back()} />}
      </AdminResourceView>
    </AuthBackground>
  );
}

type Draft = { fullName: string; birthDate: string; gender: string; phone: string; province: string; ward: string; street: string };

function draftOf(person: PersonProfile): Draft {
  return {
    fullName: person.full_name ?? '',
    birthDate: '',
    gender: labelOf(GENDER_OPTIONS, person.gender ?? 'Nam'),
    phone: person.phone_number ?? '',
    province: person.province_city ?? '',
    ward: person.ward_commune ?? '',
    street: person.street_address ?? '',
  };
}

function PersonForm({ person, onDone }: { person: PersonProfile; onDone: () => void }) {
  const initial = draftOf(person);
  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  function changes(): UpdatePersonProfile {
    const request: UpdatePersonProfile = {};
    if (draft.fullName.trim() !== initial.fullName) request.full_name = draft.fullName.trim();
    if (draft.birthDate.trim()) request.date_of_birth = draft.birthDate.trim();
    if (draft.gender !== initial.gender) request.gender = valueOf(GENDER_OPTIONS, draft.gender);
    if (draft.phone.trim() !== initial.phone) request.phone_number = draft.phone.trim();
    if (draft.province.trim() !== initial.province) request.province_city = draft.province.trim();
    if (draft.ward.trim() !== initial.ward) request.ward_commune = draft.ward.trim();
    if (draft.street.trim() !== initial.street) request.street_address = draft.street.trim();
    return request;
  }

  function validate(): boolean {
    const next: Partial<Record<keyof Draft, string>> = {};
    if (!draft.fullName.trim()) next.fullName = 'Nhập họ và tên.';
    if (draft.phone.trim() && !/^[0-9]{10}$/.test(draft.phone.trim())) next.phone = 'Số điện thoại gồm đúng 10 chữ số.';
    if (draft.birthDate.trim()) {
      const ok = /^\d{4}-\d{2}-\d{2}$/.test(draft.birthDate.trim()) && !Number.isNaN(Date.parse(draft.birthDate.trim()));
      if (!ok) next.birthDate = 'Nhập theo dạng YYYY-MM-DD.';
      else if (new Date(draft.birthDate.trim()) > new Date()) next.birthDate = 'Ngày sinh không được ở tương lai.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function save() {
    setFailure(null);
    if (!validate()) return;
    const request = changes();
    if (Object.keys(request).length === 0) {
      onDone();
      return;
    }
    setSaving(true);
    try {
      await updatePersonProfile(request);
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
        <TextField label="Họ và tên" value={draft.fullName} onChangeText={set('fullName')} autoCapitalize="words" error={errors.fullName} />
        <TextField
          label="Ngày sinh"
          value={draft.birthDate}
          onChangeText={set('birthDate')}
          placeholder="YYYY-MM-DD"
          hint={person.date_of_birth ? `Năm sinh hiện tại: ${person.date_of_birth}. Để trống nếu không đổi.` : 'Để trống nếu không đổi.'}
          keyboardType="numbers-and-punctuation"
          error={errors.birthDate}
        />
        <AdminSelectField<string>
          label="Giới tính"
          value={draft.gender}
          options={GENDER_OPTIONS.map((option) => option.label)}
          onChange={set('gender')}
        />
        <TextField label="Số điện thoại" value={draft.phone} onChangeText={set('phone')} keyboardType="phone-pad" error={errors.phone} />
        <TextField label="Tỉnh / thành phố" value={draft.province} onChangeText={set('province')} />
        <TextField label="Phường / xã" value={draft.ward} onChangeText={set('ward')} />
        <TextField label="Số nhà, đường" value={draft.street} onChangeText={set('street')} />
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
