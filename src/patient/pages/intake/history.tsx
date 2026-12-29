import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AllergyHistory, ConditionId } from '@/patient/api/intake';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { PillBottleIllustration } from '@/shared/components/auth/illustrations/pill-bottle';
import { BnChip } from '@/patient/components/bn-chip';
import { BnInput } from '@/patient/components/bn-input';
import { BnToggle } from '@/patient/components/bn-toggle';
import { IntakeHeader } from '@/patient/components/intake-header';
import { RecordTag } from '@/shared/components/records/record-tag';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { branchFor } from '@/patient/logic/branching';
import { useAutosave, useIntakeDraft } from '@/patient/logic/intake-draft';
import { intakeProgress } from '@/patient/logic/intake-progress';
import { assessRisk, CONDITIONS } from '@/patient/logic/risk';
import { mockOnlyScreen } from '@/patient/logic/mock-only';

const HISTORY: readonly { value: AllergyHistory; label: string }[] = [
  { value: 'none', label: 'Không' },
  { value: 'anaphylaxis', label: 'Phản vệ' },
  { value: 'allergy', label: 'Dị ứng' },
];

/**
 * BN-18 (P1): step 3/4, history of anaphylaxis or allergy and the conditions the patient has. "Ghi rõ tác nhân" shows only for
 * Phản vệ or Dị ứng. "Không có" excludes the other conditions. When the answers add up to a high risk the next screen is BN-19.
 */
function HistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, update } = useIntakeDraft();

  useAutosave(draft);

  const asksAgent = draft.allergyHistory === 'anaphylaxis' || draft.allergyHistory === 'allergy';
  const canContinue = draft.allergyHistory !== undefined && draft.conditions.length > 0;
  const branch = branchFor(draft.over6Weeks === true);

  function toggleCondition(id: ConditionId) {
    update((current) => {
      if (current.conditions.includes(id)) {
        return { conditions: current.conditions.filter((item) => item !== id) };
      }
      // "Không có" and the other conditions exclude each other.
      return { conditions: id === 'none' ? ['none'] : [...current.conditions.filter((item) => item !== 'none'), id] };
    });
  }

  function handleContinue() {
    router.push(assessRisk(draft).high ? '/intake/risk' : { pathname: '/record/result', params: { branch } });
  }

  return (
    <AuthBackground>
      <IntakeHeader
        {...intakeProgress('history', draft)}
        illustration={<PillBottleIllustration size={66} />}
      />
      {/* On Android the window already shrinks above the keyboard, so `padding` there would count the keyboard twice and squeeze the content. */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.block}>
            <RecordTag label={branch === 'A' ? 'BA CẤP 3.1' : 'BA MẠN 3.1'} tone="purple" />
            <ThemedText accessibilityRole="header" style={styles.title}>
              Bạn có tiền sử phản vệ hoặc dị ứng với tác nhân nào trước đây không?
            </ThemedText>
          </View>
          <BnToggle
            accessibilityLabel="Tiền sử phản vệ hoặc dị ứng"
            options={HISTORY}
            value={draft.allergyHistory}
            onChange={(allergyHistory) => update({ allergyHistory })}
          />
          {asksAgent ? (
            <View style={styles.child}>
              <BnInput label="Ghi rõ tác nhân" value={draft.allergyAgent} onChangeText={(text) => update({ allergyAgent: text })} />
            </View>
          ) : null}

          <View style={styles.block}>
            <ThemedText accessibilityRole="header" style={styles.title}>
              Bạn có đang mắc (hoặc từng được chẩn đoán) bệnh nào sau đây không?
            </ThemedText>
            <ThemedText themeColor="inkSecondary" style={styles.subtitle}>
              Có thể chọn nhiều
            </ThemedText>
          </View>
          <View style={styles.chips}>
            {CONDITIONS.map((condition) => (
              <BnChip
                key={condition.id}
                label={condition.label}
                selected={draft.conditions.includes(condition.id)}
                onPress={() => toggleCondition(condition.id)}
              />
            ))}
          </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
          <Button shape="pill" label="Tiếp tục" disabled={!canContinue} onPress={handleContinue} />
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
  block: {
    gap: 6,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
  },
  child: {
    marginLeft: 14,
    paddingLeft: 14,
    borderLeftWidth: 2,
    borderLeftColor: Colors.primaryBorder,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(HistoryScreen, 'Khai báo bệnh án');
