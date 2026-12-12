import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { RecordAssignedIllustration } from '@/doctor/components/worklist/illustrations/record-assigned';
import { Colors } from '@/shared/constants/theme';

type ConflictCardProps = {
  recordId: string;
  patientName: string;
  /** Doctor who accepted the record first. */
  resolvedBy?: string;
  /** Time they accepted it. */
  resolvedAt?: string;
  onBackToList: () => void;
  onViewReadOnly: () => void;
};

/** BS-13: dialog over a dimmed screen telling the doctor that someone else already took the record. */
export function ConflictCard({
  recordId,
  patientName,
  resolvedBy,
  resolvedAt,
  onBackToList,
  onViewReadOnly,
}: ConflictCardProps) {
  return (
    <View style={styles.overlay}>
      <View accessibilityViewIsModal accessibilityRole="alert" style={styles.card}>
        <RecordAssignedIllustration size={190} style={styles.illustration} />
        <ThemedText style={styles.title}>Hồ sơ đã có bác sĩ nhận</ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.body}>
          {recordId} của {patientName} đã được <ThemedText style={styles.strong}>{resolvedBy ?? 'bác sĩ khác'}</ThemedText> nhận
          {resolvedAt ? ` lúc ${resolvedAt}` : ''}. Danh sách đã được tải lại từ máy chủ.
        </ThemedText>
        <View style={styles.actions}>
          <Button label="Về danh sách việc" shape="pill" onPress={onBackToList} />
          <Button label="Xem hồ sơ (chỉ đọc)" variant="secondary" shape="pill" onPress={onViewReadOnly} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: Colors.worklistConflictMask,
  },
  card: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
    paddingTop: 28,
    paddingHorizontal: 22,
    paddingBottom: 22,
    borderRadius: 28,
    backgroundColor: Colors.background,
  },
  // The picture rises out of the card (negative top margin) and leans -10° as in the design.
  illustration: {
    marginTop: -124,
    marginBottom: -8,
    transform: [{ rotate: '-10deg' }],
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  strong: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  actions: {
    alignSelf: 'stretch',
    gap: 10,
    marginTop: 8,
  },
});
