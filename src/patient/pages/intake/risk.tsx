import { Redirect, useRouter } from 'expo-router';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { IntakeHeader } from '@/patient/components/intake-header';
import { PillButton } from '@/patient/components/pill-button';
import { RiskHeadline, RiskReasons, RiskThresholdNote } from '@/patient/components/risk-card';
import { Colors } from '@/shared/constants/theme';
import { branchFor } from '@/patient/logic/branching';
import { useAutosave, useIntakeDraft } from '@/patient/logic/intake-draft';
import { intakeProgress } from '@/patient/logic/intake-progress';
import { assessRisk } from '@/patient/logic/risk';
import { mockOnlyScreen } from '@/patient/logic/mock-only';

/**
 * BN-19 (P1): step 3/4, the warning "Bạn có yếu tố nguy cơ cao" with the grounds it rests on (never a black box). It is only
 * reached when `assessRisk` says high; otherwise the declaration goes straight on.
 */
function RiskScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft } = useIntakeDraft();
  const risk = assessRisk(draft);
  const recordTarget = { pathname: '/record/result', params: { branch: branchFor(draft.over6Weeks === true) } } as const;

  useAutosave(draft);

  if (!risk.high) {
    return <Redirect href={recordTarget} />;
  }

  async function handleNearestClinic() {
    // ASSUMPTION: the design gives no target for "Xem cơ sở y tế gần nhất"; this opens a map search (no location permission asked).
    try {
      await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('cơ sở y tế gần nhất')}`);
    } catch {
      // No app can open the link: the warning stays on screen, which is what matters.
    }
  }

  return (
    <AuthBackground>
      <IntakeHeader {...intakeProgress('risk', draft)} />
      <ScrollView contentContainerStyle={styles.content}>
        <RiskHeadline />
        <RiskReasons reasons={risk.reasons} />
        <RiskThresholdNote />
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <PillButton
          tone="danger"
          label="Xem cơ sở y tế gần nhất"
          icon={<AntIcon name="EnvironmentFilled" size={16} color={Colors.onPrimary} />}
          onPress={handleNearestClinic}
        />
        <PillButton tone="ghost" label="Tiếp tục khai báo bệnh án" onPress={() => router.replace(recordTarget)} />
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
  footer: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(RiskScreen, 'Khai báo bệnh án');
