import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { PatientRedAlertIllustration } from '@/patient/components/illustrations/patient-red-alert';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/** BN-19: the red card that says the patient is at high risk and should go to a clinic. */
export function RiskHeadline() {
  return (
    <View accessibilityRole="alert" style={styles.headline}>
      <View pointerEvents="none" style={styles.circle} />
      <View pointerEvents="none" style={styles.picture}>
        <PatientRedAlertIllustration size={58} />
      </View>
      <ThemedText themeColor="onPrimary" style={styles.eyebrow}>
        HỆ THỐNG TỰ ĐỘNG ĐÁNH GIÁ
      </ThemedText>
      <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.title}>
        Bạn có yếu tố nguy cơ cao
      </ThemedText>
      <ThemedText themeColor="onPrimary" style={styles.advice}>
        Nên đến cơ sở y tế / nhập viện để được đánh giá ngay, không tự theo dõi tại nhà.
      </ThemedText>
    </View>
  );
}

/** BN-19: the list of grounds, one line each, so the warning is never a black box. */
export function RiskReasons({ reasons }: { reasons: string[] }) {
  return (
    <View style={styles.reasons}>
      <ThemedText themeColor="inkTertiary" style={styles.reasonsTitle}>
        CĂN CỨ CẢNH BÁO
      </ThemedText>
      {reasons.map((reason) => (
        <View key={reason} style={styles.reason}>
          <AntIcon name="ExclamationCircleFilled" size={16} color={Colors.error} />
          <ThemedText style={styles.reasonText}>{reason}</ThemedText>
        </View>
      ))}
    </View>
  );
}

/** BN-19: the amber note that the thresholds still wait for a clinician. */
export function RiskThresholdNote() {
  return (
    <View style={styles.note}>
      <View style={styles.noteTile}>
        <AntIcon name="ExclamationCircleFilled" size={16} color={Colors.warning} />
      </View>
      <ThemedText style={styles.noteText}>Ngưỡng cảnh báo cụ thể đang chờ bác sĩ lâm sàng chốt.</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  headline: {
    gap: 8,
    padding: 20,
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: Colors.error,
  },
  circle: {
    position: 'absolute',
    right: -36,
    top: -36,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.onDangerFaint,
  },
  picture: {
    position: 'absolute',
    right: 10,
    top: 12,
  },
  eyebrow: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
    opacity: 0.9,
  },
  title: {
    maxWidth: 240,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
  },
  advice: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
    opacity: 0.95,
  },
  reasons: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  reasonsTitle: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  reason: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reasonText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.background,
    // Design: 0 6px 14px -10px rgba(250,140,22,.18), 0 1px 3px -1px rgba(20,20,60,.05).
    shadowColor: Colors.worklistPendingDot,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 1,
  },
  noteTile: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.warningSoft,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});
