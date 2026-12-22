import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { lookupHis } from '@/patient/api/intake';
import { getApiBaseUrl } from '@/shared/api/client';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { getCurrentSession } from '@/shared/auth/session';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { BnInput } from '@/patient/components/bn-input';
import { ChoiceRow } from '@/patient/components/choice-row';
import { PatientCheckupIllustration } from '@/patient/components/illustrations/patient-checkup';
import { IntakeHeader } from '@/patient/components/intake-header';
import { PhotoPlaceholder } from '@/patient/components/photo-placeholder';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { useIntakeDraft } from '@/patient/logic/intake-draft';
import { intakeProgress } from '@/patient/logic/intake-progress';

/** BN-10: step 1/4, "have you been examined at the hospital before?". A HIS code fills the next screen; no code means a new record. */
export default function IdentityScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, update } = useIntakeDraft();
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  // AUTH_REGISTER_PATIENT requires a HIS code, so a new patient is told before filling in the next screen.
  const needsCodeLater = !draft.seenAtHospital && Boolean(getApiBaseUrl()) && !getCurrentSession();
  const canContinue = !draft.seenAtHospital || draft.hisCode.trim().length > 0;

  async function handleContinue() {
    setNotice(null);
    // With a backend there is no lookup: the code goes with the registration and the patient fills in the next screen.
    if (!draft.seenAtHospital || getApiBaseUrl()) {
      // A record looked up earlier filled the next screen: a new record starts empty.
      update(
        draft.fromHis
          ? { fromHis: false, fullName: '', birthYear: '', gender: undefined, phone: '', heightCm: '', weightKg: '', occupation: '' }
          : { fromHis: false },
      );
      router.push('/intake/admin');
      return;
    }
    setLoading(true);
    try {
      const record = await lookupHis(draft.hisCode);
      if (!record) {
        // Copy drafted by the agent: the design has no "code not found" state. Needs designer sign-off.
        setNotice({ title: 'Không tìm thấy mã bệnh nhân', message: 'Kiểm tra lại mã in trên sổ khám hoặc phiếu thu của bạn.' });
        return;
      }
      update({ ...record, fromHis: true });
      router.push('/intake/admin');
    } catch (error) {
      setNotice(resetNotice(error, 'Không tra được mã bệnh nhân'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthBackground>
      <IntakeHeader {...intakeProgress('identity', draft)} illustration={<PatientCheckupIllustration size={66} />} />
      {/* On Android the window already shrinks above the keyboard, so `padding` there would count the keyboard twice and squeeze the content. */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        {/* With the keyboard up the list is short: an error under the field would sit out of view, so the list scrolls to it. */}
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onContentSizeChange={() => {
            if (notice) {
              scroll.current?.scrollToEnd({ animated: true });
            }
          }}
          contentContainerStyle={styles.content}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Bạn đã từng khám tại viện chưa?
          </ThemedText>
          <View accessibilityRole="radiogroup" style={styles.choices}>
            <ChoiceRow
              label="Đã khám — tôi có mã bệnh nhân HIS"
              selected={draft.seenAtHospital}
              onPress={() => update({ seenAtHospital: true })}
            />
            <ChoiceRow
              label="Lần đầu — tạo hồ sơ mới"
              selected={!draft.seenAtHospital}
              onPress={() => update({ seenAtHospital: false })}
            />
          </View>

          {draft.seenAtHospital ? (
            <View style={styles.hisCard}>
              <BnInput
                label="Mã bệnh nhân HIS"
                prefixIcon="IdcardOutlined"
                placeholder="DL-2026-0"
                value={draft.hisCode}
                onChangeText={(text) => {
                  update({ hisCode: text });
                  setNotice(null);
                }}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <ThemedText themeColor="inkTertiary" style={styles.hint}>
                Mã in trên sổ khám hoặc phiếu thu của bạn.
              </ThemedText>
              <PhotoPlaceholder height={96} radius={12} label="ảnh minh hoạ vị trí mã trên phiếu thu" />
            </View>
          ) : null}

          {needsCodeLater ? (
            <ThemedText themeColor="inkTertiary" style={styles.hint}>
              Để tạo tài khoản, bạn vẫn cần mã bệnh nhân HIS in trên sổ khám hoặc phiếu thu.
            </ThemedText>
          ) : null}

          {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
          <Button shape="pill" label="Tiếp tục" loading={loading} disabled={!canContinue} onPress={handleContinue} />
        </View>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 18,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  choices: {
    gap: 10,
  },
  hisCard: {
    gap: 12,
    padding: 14,
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: Colors.fillQuaternary,
  },
  hint: {
    marginTop: -4,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
