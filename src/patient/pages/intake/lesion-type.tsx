import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LesionType } from '@/patient/api/intake';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { PatientInjuryIllustration } from '@/patient/components/illustrations/patient-injury';
import { IntakeHeader } from '@/patient/components/intake-header';
import { LesionTypeCard } from '@/patient/components/lesion-type-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { useAutosave, useIntakeDraft } from '@/patient/logic/intake-draft';
import { intakeProgress } from '@/patient/logic/intake-progress';
import { mockOnlyScreen } from '@/patient/logic/mock-only';

const TYPES: readonly { value: LesionType; title: string; description: string; photoLabel: string }[] = [
  { value: 'urticaria', title: 'Mày đay', description: 'Sẩn đỏ, gồ lên, rất ngứa', photoLabel: 'ảnh sẩn phù' },
  { value: 'angioedema', title: 'Phù mạch', description: 'Sưng nề sâu, căng tức, ít ngứa', photoLabel: 'ảnh phù mạch' },
  { value: 'both', title: 'Cả hai', description: 'Vừa sẩn ngứa, vừa sưng nề', photoLabel: 'ảnh cả hai' },
];

/** BN-13: step 2/4, which kind of lesion. The pictures are placeholders until the hospital supplies real photos (as the design says). */
function LesionTypeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, update } = useIntakeDraft();

  useAutosave(draft);

  return (
    <AuthBackground>
      <IntakeHeader
        {...intakeProgress('lesion-type', draft)}
        illustration={<PatientInjuryIllustration size={66} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText accessibilityRole="header" style={styles.title}>
          Bạn bị nổi sẩn đỏ ngứa, hay sưng nề da không ngứa, hay cả hai?
        </ThemedText>
        <View accessibilityRole="radiogroup" style={styles.cards}>
          {TYPES.map((type) => (
            <LesionTypeCard
              key={type.value}
              title={type.title}
              description={type.description}
              photoLabel={type.photoLabel}
              selected={draft.lesionType === type.value}
              onPress={() => update({ lesionType: type.value })}
            />
          ))}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" label="Tiếp tục" disabled={!draft.lesionType} onPress={() => router.push('/intake/photos')} />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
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
  cards: {
    gap: 12,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(LesionTypeScreen, 'Khai báo bệnh án');
