import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isValidPhone } from '@/patient/api/auth';
import { checkPhoneInUse } from '@/patient/api/intake';
import type { PatientGender } from '@/doctor/api/patients';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { BnInput } from '@/patient/components/bn-input';
import { BnToggle } from '@/patient/components/bn-toggle';
import { InUseSheet } from '@/patient/components/in-use-sheet';
import { IntakeHeader } from '@/patient/components/intake-header';
import { formatPhone } from '@/shared/components/patients/validate';
import { RecordTag } from '@/shared/components/records/record-tag';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { useAutosave, useIntakeDraft } from '@/patient/logic/intake-draft';
import { intakeProgress, registersAccount } from '@/patient/logic/intake-progress';

const GENDERS: readonly { value: PatientGender; label: string }[] = [
  { value: 'male', label: 'Nam' },
  { value: 'female', label: 'Nữ' },
];

/**
 * BN-11: step 1/4, administrative data (filled from the HIS when the patient gave a code). BN-12 is the popup over it when the
 * phone number already belongs to a record. The header shows "Đã lưu" once the draft is stored (it stores itself).
 */
export default function AdminScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, update, save, saveState } = useIntakeDraft();
  const [busy, setBusy] = useState(false);
  const [inUse, setInUse] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);

  useAutosave(draft);

  const yearOk = /^\d{4}$/.test(draft.birthYear) && Number(draft.birthYear) >= 1900 && Number(draft.birthYear) <= new Date().getFullYear();
  const canContinue = draft.fullName.trim().length > 0 && yearOk && draft.gender !== undefined && isValidPhone(draft.phone);

  async function handleContinue() {
    setNotice(null);
    setBusy(true);
    try {
      // The number of a record found in the HIS is that record's own, so only a new profile is checked for a clash.
      if (!draft.fromHis && (await checkPhoneInUse(draft.phone))) {
        setInUse(true);
        return;
      }
      await save();
      // G5: with a backend and nobody signed in, the patient creates the account before the clinical steps.
      router.push(registersAccount() ? '/intake/account' : '/intake/lesion-type');
    } catch (error) {
      setNotice(resetNotice(error, 'Không lưu được thông tin'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthBackground>
      <IntakeHeader {...intakeProgress('admin', draft)} saved={saveState === 'saved'} />
      {/* On Android the window already shrinks above the keyboard (as the admin forms rely on), so `padding` there would count the keyboard twice and squeeze the fields. */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {draft.fromHis ? (
            <View style={styles.tags}>
              <RecordTag label="BA MẠN · A1" tone="purple" />
              <RecordTag label="Điền sẵn từ HIS" tone="cyan" />
            </View>
          ) : null}

          <BnInput label="Họ và tên" value={draft.fullName} onChangeText={(text) => update({ fullName: text })} autoCapitalize="words" />

          <View style={styles.pair}>
            <View style={styles.half}>
              <BnInput
                label="Năm sinh"
                value={draft.birthYear}
                onChangeText={(text) => update({ birthYear: text.replace(/\D/g, '').slice(0, 4) })}
                keyboardType="number-pad"
                maxLength={4}
                status={draft.birthYear.length === 4 && !yearOk ? 'error' : undefined}
              />
            </View>
            <BnToggle label="Giới tính" options={GENDERS} value={draft.gender} onChange={(gender) => update({ gender })} />
          </View>

          <BnInput
            label="Số điện thoại liên hệ"
            prefixIcon="PhoneOutlined"
            value={draft.phone}
            onChangeText={(text) => update({ phone: formatPhone(text) })}
            keyboardType="phone-pad"
            maxLength={12}
          />

          <View style={styles.pair}>
            <View style={styles.half}>
              <BnInput
                label="Chiều cao"
                suffixText="cm"
                value={draft.heightCm}
                onChangeText={(text) => update({ heightCm: text.replace(/\D/g, '').slice(0, 3) })}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.half}>
              <BnInput
                label="Cân nặng"
                suffixText="kg"
                value={draft.weightKg}
                onChangeText={(text) => update({ weightKg: text.replace(/\D/g, '').slice(0, 3) })}
                keyboardType="number-pad"
              />
            </View>
          </View>

          {/* ASSUMPTION: the design draws the occupation as a select with a chevron but lists no options, so it is a free text field without the chevron. */}
          <BnInput
            label="Nghề nghiệp"
            value={draft.occupation}
            onChangeText={(text) => update({ occupation: text })}
          />

          {draft.fromHis ? (
            <View style={styles.info}>
              <View style={styles.infoIcon}>
                <AntIcon name="SyncOutlined" size={16} color={Colors.primary} />
              </View>
              <ThemedText style={styles.infoText}>
                Dân tộc, địa chỉ, BHYT, người nhà lấy tự động từ hệ thống HIS — không hỏi lại.
              </ThemedText>
            </View>
          ) : null}

          {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
          <Button shape="pill" label="Lưu và tiếp tục" loading={busy} disabled={!canContinue} onPress={handleContinue} />
        </View>
      </KeyboardAvoidingView>

      <InUseSheet
        visible={inUse}
        onSignIn={() => {
          setInUse(false);
          router.push('/phone-login');
        }}
        onOtherNumber={() => {
          setInUse(false);
          update({ phone: '' });
        }}
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  tags: {
    flexDirection: 'row',
    gap: 6,
  },
  pair: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  infoIcon: {
    paddingTop: 2,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
