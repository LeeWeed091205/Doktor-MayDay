import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';

type WorklistEmptyProps = {
  onFindPatient: () => void;
};

/** BS-10b, empty variant: no record is waiting for this doctor. */
export function WorklistEmpty({ onFindPatient }: WorklistEmptyProps) {
  return (
    <View style={styles.container}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.illustration}>
        <MedicalRecordIllustration size={173} style={styles.rotated} />
      </View>
      <ThemedText style={styles.title}>Không có hồ sơ chờ nhận</ThemedText>
      <ThemedText themeColor="inkSecondary" style={styles.message}>
        Hồ sơ mới được gán cho bạn sẽ hiện ở đây. Bạn cũng có thể tạo bệnh án từ tab Bệnh nhân.
      </ThemedText>
      <View style={styles.action}>
        <Button label="Tìm bệnh nhân" variant="secondary" shape="pill" onPress={onFindPatient} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 12,
    paddingTop: 40,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  illustration: {
    width: 173,
    height: 173,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotated: {
    transform: [{ rotate: '-8deg' }],
  },
  title: {
    marginTop: 8,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 600,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  action: {
    marginTop: 8,
  },
});
