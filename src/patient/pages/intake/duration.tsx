import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getPreviousPhoto, type PapuleDuration } from '@/patient/api/intake';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { BnToggle } from '@/patient/components/bn-toggle';
import { BranchBadge } from '@/patient/components/branch-badge';
import { RadioDot } from '@/patient/components/choice-row';
import { PatientQuestionIllustration } from '@/patient/components/illustrations/patient-question';
import { IntakeHeader } from '@/patient/components/intake-header';
import { RecordTag } from '@/shared/components/records/record-tag';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { branchFor } from '@/patient/logic/branching';
import { useAutosave, useIntakeDraft } from '@/patient/logic/intake-draft';
import { intakeProgress } from '@/patient/logic/intake-progress';
import { mockOnlyScreen } from '@/patient/logic/mock-only';

const DURATIONS: readonly { value: PapuleDuration; label: string }[] = [
  { value: 'under1h', label: 'Dưới 1 giờ' },
  { value: '1to24h', label: '1 – 24 giờ' },
  { value: 'over24h', label: 'Trên 24 giờ' },
];

/**
 * BN-15: step 2/4, the branching question. Answering "6 weeks or more?" shows the branch the system recorded at once; the next
 * step is BN-16 when the patient has a photo from before, otherwise BN-17. The design's purple "APP" tag is kept as drawn.
 */
function DurationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, update } = useIntakeDraft();
  const [busy, setBusy] = useState(false);

  useAutosave(draft);

  const answered = draft.over6Weeks !== undefined;
  const canContinue = answered && draft.papuleDuration !== undefined;

  async function handleContinue() {
    setBusy(true);
    try {
      const previous = draft.fromHis ? await getPreviousPhoto(draft.hisCode) : null;
      update({ hasPreviousPhoto: previous != null });
      router.push(previous ? '/intake/compare' : '/intake/triggers');
    } catch {
      // The photo history is only a nicety: when it cannot be read the comparison step is skipped.
      update({ hasPreviousPhoto: false });
      router.push('/intake/triggers');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthBackground>
      <IntakeHeader
        {...intakeProgress('duration', draft)}
        illustration={<PatientQuestionIllustration size={66} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.block}>
          <RecordTag label="APP" tone="purple" />
          <ThemedText accessibilityRole="header" style={styles.title}>
            Tình trạng của bạn đã kéo dài trên 6 tuần chưa?
          </ThemedText>
        </View>
        <View accessibilityRole="radiogroup" style={styles.pair}>
          <WeeksCard word="Rồi" detail="≥ 6 tuần" selected={draft.over6Weeks === true} onPress={() => update({ over6Weeks: true })} />
          <WeeksCard word="Chưa" detail="< 6 tuần" selected={draft.over6Weeks === false} onPress={() => update({ over6Weeks: false })} />
        </View>

        <ThemedText accessibilityRole="header" style={styles.title}>
          Mỗi nốt sẩn phù đơn lẻ thường biến mất trong bao lâu?
        </ThemedText>
        <BnToggle
          accessibilityLabel="Thời gian mỗi nốt sẩn phù tồn tại"
          options={DURATIONS}
          value={draft.papuleDuration}
          onChange={(papuleDuration) => update({ papuleDuration })}
        />

        {answered ? <BranchBadge branch={branchFor(draft.over6Weeks === true)} /> : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" label="Tiếp tục" loading={busy} disabled={!canContinue} onPress={handleContinue} />
      </View>
    </AuthBackground>
  );
}

function WeeksCard({ word, detail, selected, onPress }: { word: string; detail: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${word}, ${detail}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.card, selected && styles.cardSelected]}>
      <View style={styles.cardTop}>
        <ThemedText themeColor={selected ? 'primary' : 'text'} style={styles.cardWord}>
          {word}
        </ThemedText>
        <RadioDot selected={selected} />
      </View>
      <ThemedText themeColor="inkSecondary" style={styles.cardDetail}>
        {detail}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  pair: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    flex: 1,
    minHeight: 88,
    gap: 2,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardSelected: {
    // 2 px border instead of 1: the padding drops by 1 px so the card keeps its size.
    padding: 13,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardWord: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
  },
  cardDetail: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(DurationScreen, 'Khai báo bệnh án');
