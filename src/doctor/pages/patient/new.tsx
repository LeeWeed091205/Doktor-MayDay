import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import { ApiError } from '@/shared/api/client';
import {
  createPatient,
  lookupHis,
  PatientApiError,
  searchPatients,
  type PatientGender,
} from '@/doctor/api/patients';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { BottomActionBar } from '@/doctor/components/patients/bottom-action-bar';
import { GenderToggle } from '@/doctor/components/patients/gender-toggle';
import { PatientIllustration } from '@/shared/components/patients/illustrations/patient';
import { PatientHeader } from '@/doctor/components/patients/patient-header';
import { patientHref } from '@/doctor/components/patients/patient-href';
import { PatientInput } from '@/doctor/components/patients/patient-input';
import {
  formatDobInput,
  formatPhone,
  isoToDob,
  isValidCode,
  normalizePhone,
  parseDob,
  validateNewPatient,
  type NewPatientForm,
} from '@/shared/components/patients/validate';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type Owner = { id: string; code: string; name: string };

const EMPTY_FORM: NewPatientForm = { code: '', name: '', phone: '', birthDate: '', gender: 'female', nationalId: '' };

/** BS-22: register a new patient. Creating one goes on to their first record. */
export default function NewPatientScreen() {
  const router = useRouter();
  // The design shows "Nữ" chosen by default.
  const [form, setForm] = useState<NewPatientForm>(EMPTY_FORM);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [hisLoading, setHisLoading] = useState(false);
  const [hisError, setHisError] = useState<string | undefined>();
  const [syncedAt, setSyncedAt] = useState<string | undefined>();
  const [phoneLookup, setPhoneLookup] = useState<{ phone: string; owner?: Owner } | undefined>();
  const [codeOwner, setCodeOwner] = useState<Owner | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | undefined>();

  const validation = validateNewPatient(form);
  const phoneDigits = normalizePhone(form.phone);
  // Who already owns this number: only trusted while it is the number that was looked up.
  const phoneOwner = phoneLookup?.phone === phoneDigits ? phoneLookup.owner : undefined;
  const canSubmit = validation.ok && !phoneOwner && !submitting;

  useEffect(() => {
    if (!/^0\d{9}$/.test(phoneDigits)) {
      return undefined;
    }
    let active = true;
    searchPatients(phoneDigits, 'phone')
      .then(({ items }) => {
        if (active) {
          const owner = items[0];
          setPhoneLookup({ phone: phoneDigits, owner: owner && { id: owner.id, code: owner.code, name: owner.name } });
        }
      })
      // The check is a convenience: creating the patient reports a duplicate number as well.
      .catch((error: unknown) => console.warn('Cannot check the phone number', error));
    return () => {
      active = false;
    };
  }, [phoneDigits]);

  function update<K extends keyof NewPatientForm>(key: K, value: NewPatientForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setNotice(undefined);
    if (key === 'code') {
      setCodeOwner(undefined);
    }
  }

  function touch(key: string) {
    setTouched((current) => ({ ...current, [key]: true }));
  }

  async function openProfile(owner: Owner) {
    try {
      router.push(await patientHref(owner.id, owner.name));
    } catch (error) {
      setNotice(resetNotice(error, 'Không mở được hồ sơ'));
    }
  }

  async function handleLookup() {
    if (!isValidCode(form.code)) {
      // Copy drafted by the agent: the design has no message for this. Needs designer sign-off.
      setHisError('Nhập mã dạng BN-000123 trước.');
      return;
    }
    setHisLoading(true);
    setHisError(undefined);
    try {
      const found = await lookupHis(form.code);
      setForm({
        code: found.code,
        name: found.name,
        phone: formatPhone(found.phone),
        birthDate: isoToDob(found.birthDate),
        gender: found.gender,
        nationalId: form.nationalId,
      });
      setSyncedAt(found.syncedAt);
      setCodeOwner(undefined);
    } catch (error) {
      setSyncedAt(undefined);
      // Copy drafted by the agent. Needs designer sign-off.
      const notFound = error instanceof ApiError && error.status === 404;
      setHisError(notFound ? 'Không tìm thấy mã trong HIS.' : resetNotice(error, '').message);
    } finally {
      setHisLoading(false);
    }
  }

  async function handleSubmit() {
    const birthDate = parseDob(form.birthDate);
    if (!birthDate) {
      return;
    }
    setSubmitting(true);
    setNotice(undefined);
    try {
      const created = await createPatient({
        code: form.code.trim().toUpperCase(),
        name: form.name,
        phone: phoneDigits,
        birthDate,
        gender: form.gender,
        nationalId: form.nationalId || undefined,
      });
      router.replace(await patientHref(created.id, created.name));
    } catch (error) {
      if (error instanceof PatientApiError && error.status === 409 && error.existing) {
        // The number or the ID already belongs to someone: show it under the right field.
        if (error.existing.code === form.code.trim().toUpperCase()) {
          setCodeOwner(error.existing);
        } else {
          setPhoneLookup({ phone: phoneDigits, owner: error.existing });
        }
      } else {
        setNotice(resetNotice(error, 'Không thể tạo bệnh nhân'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthBackground>
      <PatientHeader
        title="Tiếp nhận bệnh nhân mới"
        tall
        right={<PatientIllustration size={66} style={styles.headerIllustration} />}
      />

      {/* Expo docs (keyboard-handling): on Android the app is edge-to-edge, so the window does not resize for the keyboard; set `behavior` on both platforms. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Field label="Mã bệnh nhân (HIS)" required>
            <View style={styles.codeRow}>
              <View style={styles.flex}>
                <PatientInput
                  accessibilityLabel="Mã bệnh nhân (HIS)"
                  prefixIcon="IdcardOutlined"
                  placeholder="BN-000123"
                  value={form.code}
                  onChangeText={(text) => update('code', text.toUpperCase())}
                  onBlur={() => touch('code')}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  status={codeOwner || (touched.code && validation.errors.code) ? 'error' : undefined}
                />
              </View>
              <View style={styles.hisButton}>
                <Button label="Lấy từ HIS" variant="secondary" loading={hisLoading} onPress={handleLookup} />
              </View>
            </View>
            {codeOwner ? (
              <FieldError>
                Mã này đã thuộc về {codeOwner.code} {codeOwner.name}. <OpenProfile onPress={() => openProfile(codeOwner)} />
              </FieldError>
            ) : touched.code && validation.errors.code ? (
              <FieldError>{validation.errors.code}</FieldError>
            ) : null}
            {hisError ? <FieldError>{hisError}</FieldError> : null}
            {syncedAt && !hisError ? (
              <View style={styles.synced}>
                <AntIcon name="CheckCircleFilled" size={13} color={Colors.success} />
                <ThemedText style={styles.syncedText}>Đã đồng bộ từ HIS lúc {syncedAt}</ThemedText>
              </View>
            ) : null}
          </Field>

          <Field label="Họ và tên" required>
            <PatientInput
              accessibilityLabel="Họ và tên"
              prefixIcon="UserOutlined"
              placeholder="Nguyễn Văn A"
              value={form.name}
              onChangeText={(text) => update('name', text)}
              autoCapitalize="words"
            />
          </Field>

          <Field label="Số điện thoại" required>
            <PatientInput
              accessibilityLabel="Số điện thoại"
              prefixIcon="PhoneOutlined"
              placeholder="0912 345 678"
              value={form.phone}
              onChangeText={(text) => update('phone', formatPhone(text))}
              onBlur={() => touch('phone')}
              keyboardType="phone-pad"
              status={phoneOwner || (touched.phone && validation.errors.phone) ? 'error' : undefined}
            />
            {phoneOwner ? (
              <FieldError>
                Số này đã thuộc về {phoneOwner.code} {phoneOwner.name}. <OpenProfile onPress={() => openProfile(phoneOwner)} />
              </FieldError>
            ) : touched.phone && validation.errors.phone ? (
              <FieldError>{validation.errors.phone}</FieldError>
            ) : null}
          </Field>

          <View style={styles.pair}>
            <View style={styles.flex}>
              <Field label="Ngày sinh">
                <PatientInput
                  accessibilityLabel="Ngày sinh"
                  suffixIcon="CalendarOutlined"
                  placeholder="dd/mm/yyyy"
                  value={form.birthDate}
                  onChangeText={(text) => update('birthDate', formatDobInput(text))}
                  onBlur={() => touch('birthDate')}
                  keyboardType="number-pad"
                  maxLength={10}
                  status={touched.birthDate && validation.errors.birthDate ? 'error' : undefined}
                />
              </Field>
            </View>
            <View style={styles.flex}>
              <Field label="Giới tính">
                <GenderToggle value={form.gender} onChange={(gender: PatientGender) => update('gender', gender)} />
              </Field>
            </View>
          </View>
          {touched.birthDate && validation.errors.birthDate ? <FieldError>{validation.errors.birthDate}</FieldError> : null}

          <Field label="Số CCCD">
            <PatientInput
              accessibilityLabel="Số CCCD"
              prefixIcon="IdcardOutlined"
              placeholder="12 chữ số"
              value={form.nationalId}
              onChangeText={(text) => update('nationalId', text.replace(/\D/g, '').slice(0, 12))}
              onBlur={() => touch('nationalId')}
              keyboardType="number-pad"
              maxLength={12}
              status={touched.nationalId && validation.errors.nationalId ? 'error' : undefined}
            />
            {touched.nationalId && validation.errors.nationalId ? (
              <FieldError>{validation.errors.nationalId}</FieldError>
            ) : null}
          </Field>

          {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}
        </ScrollView>

        <BottomActionBar label="Tạo bệnh nhân" size="cta" loading={submitting} disabled={!canSubmit} onPress={handleSubmit} />
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

function Field({ label, required = false, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <ThemedText style={styles.label}>
        {label}
        {required ? <ThemedText themeColor="error"> *</ThemedText> : null}
      </ThemedText>
      {children}
    </View>
  );
}

function FieldError({ children }: { children: ReactNode }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.fieldError}>
      <View style={styles.fieldErrorIcon}>
        <AntIcon name="CloseCircleFilled" size={14} color={Colors.error} />
      </View>
      <ThemedText themeColor="error" style={styles.fieldErrorText}>
        {children}
      </ThemedText>
    </View>
  );
}

function OpenProfile({ onPress }: { onPress: () => void }) {
  return (
    <ThemedText accessibilityRole="link" themeColor="error" onPress={onPress} style={styles.link}>
      Mở hồ sơ
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  headerIllustration: {
    marginVertical: -8,
    marginRight: -8,
    transform: [{ rotate: '10deg' }],
  },
  content: {
    gap: 14,
    paddingTop: 4,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 500,
  },
  codeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  hisButton: {
    minWidth: 100,
  },
  pair: {
    flexDirection: 'row',
    gap: 12,
  },
  synced: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  syncedText: {
    fontSize: 13,
    lineHeight: 20,
    color: Colors.success,
  },
  fieldError: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  fieldErrorIcon: {
    paddingTop: 3,
  },
  fieldErrorText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  link: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});
