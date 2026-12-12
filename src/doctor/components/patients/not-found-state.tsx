import { StyleSheet, View } from 'react-native';

import type { PatientSearchMode } from '@/doctor/api/patients';
import { MicroscopeIllustration } from '@/shared/components/patients/illustrations/microscope';
import { ThemedText } from '@/shared/components/themed-text';

type NotFoundStateProps = {
  query: string;
  mode: PatientSearchMode;
};

/** BS-21: nobody matches the search. The "Tiếp nhận bệnh nhân mới" button is pinned by the screen. */
export function NotFoundState({ query, mode }: NotFoundStateProps) {
  // The phone wording is the design's; the name wording is drafted by the agent. Needs designer sign-off.
  const message =
    mode === 'phone'
      ? `Không có bệnh nhân nào dùng số ${query}. Kiểm tra lại số hoặc tiếp nhận bệnh nhân mới.`
      : `Không có bệnh nhân nào tên “${query}”. Kiểm tra lại tên hoặc tiếp nhận bệnh nhân mới.`;

  return (
    <View style={styles.container}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.illustration}>
        <MicroscopeIllustration size={184} style={styles.rotated} />
      </View>
      <ThemedText accessibilityRole="header" style={styles.title}>
        Không tìm thấy bệnh nhân
      </ThemedText>
      <ThemedText themeColor="inkSecondary" style={styles.message}>
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 12,
    paddingTop: 40,
    paddingHorizontal: 8,
  },
  illustration: {
    width: 184,
    height: 184,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The design adds a CSS drop-shadow to the artwork; React Native cannot shadow an SVG, so it is left out.
  rotated: {
    transform: [{ rotate: '-8deg' }],
  },
  title: {
    marginTop: 12,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
