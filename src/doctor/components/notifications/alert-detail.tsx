import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';

import type { NotificationDetail, NotificationStep } from '@/doctor/api/notifications';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { initials } from '@/doctor/components/worklist/format';
import { Colors } from '@/shared/constants/theme';

const STEP_DOT: Record<NotificationStep['tone'], string> = {
  error: Colors.error,
  primary: Colors.primary,
  muted: Colors.fill,
};

/** Red bar at the top of BS-51: what to tell a patient who is struggling to breathe. "115" is bold. */
export function EmergencyNotice() {
  return (
    <View accessibilityRole="alert" style={styles.notice}>
      <View style={styles.noticeIcon}>
        <AntIcon name="WarningFilled" size={18} color={Colors.onPrimary} />
      </View>
      <ThemedText themeColor="onPrimary" style={styles.noticeText}>
        Nếu bệnh nhân khó thở, khàn tiếng hoặc sưng lưỡi: hướng dẫn gọi <ThemedText themeColor="onPrimary" style={styles.bold}>115</ThemedText>{' '}
        hoặc đến cấp cứu ngay. App không thay thế cấp cứu.
      </ThemedText>
    </View>
  );
}

/** Striped grey placeholder for a photo the patient sent (the photo itself is out of scope: no photo source yet). */
function PhotoPlaceholder({ index }: { index: number }) {
  const id = `alert-stripes-${index}`;
  return (
    <View style={styles.photo}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Pattern id={id} width={16} height={16} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <Rect width={8} height={16} fill={Colors.text} fillOpacity={0.02} />
            <Rect x={8} width={8} height={16} fill={Colors.text} fillOpacity={0.04} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      <AntIcon name="PictureOutlined" size={24} color={Colors.inkTertiary} />
    </View>
  );
}

/** Patient row, what the patient sent (symptom tags, message, photos) and the three handling steps of BS-51. */
export function AlertDetail({ detail }: { detail: NotificationDetail }) {
  const meta = [
    detail.patientCode,
    detail.patientGender,
    detail.patientAge !== undefined ? `${detail.patientAge} tuổi` : undefined,
    detail.recordId,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <View style={styles.patient}>
        <View style={styles.avatar}>
          <ThemedText style={styles.avatarText}>{initials(detail.patientName)}</ThemedText>
        </View>
        <View style={styles.patientBody}>
          <ThemedText style={styles.name}>{detail.patientName}</ThemedText>
          <ThemedText themeColor="inkSecondary" style={styles.meta}>
            {meta}
          </ThemedText>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
            Nội dung bệnh nhân gửi
          </ThemedText>
          <ThemedText themeColor="inkTertiary" style={styles.sectionTime}>
            {detail.sourceTime}
          </ThemedText>
        </View>
        <View style={styles.symptoms}>
          {detail.symptoms.map((symptom) => (
            <View key={symptom} style={styles.symptom}>
              <ThemedText style={styles.symptomText}>{symptom}</ThemedText>
            </View>
          ))}
        </View>
        {detail.message ? (
          <ThemedText themeColor="inkSecondary" style={styles.message}>
            {detail.message}
          </ThemedText>
        ) : null}
        {detail.photoCount > 0 ? (
          <View style={styles.photos}>
            {Array.from({ length: detail.photoCount }, (_, index) => (
              <PhotoPlaceholder key={index} index={index} />
            ))}
          </View>
        ) : null}
      </View>

      <View>
        {detail.steps.map((step) => (
          <View key={step.label} style={styles.step}>
            <View style={[styles.stepDot, { backgroundColor: STEP_DOT[step.tone] }]} />
            <ThemedText themeColor="inkSecondary" style={styles.stepLabel}>
              {step.label}
            </ThemedText>
            <ThemedText themeColor="inkTertiary" style={styles.stepTime}>
              {step.time}
            </ThemedText>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: Colors.error,
  },
  noticeIcon: {
    paddingTop: 2,
  },
  noticeText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
  },
  bold: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 700,
  },
  patient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.warningSoft,
  },
  avatarText: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
    color: Colors.warning,
  },
  patientBody: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  meta: {
    fontSize: 13,
    lineHeight: 20,
  },
  section: {
    gap: 8,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  sectionTime: {
    fontSize: 13,
    lineHeight: 20,
  },
  symptoms: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  symptom: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.tagRedBorder,
    backgroundColor: Colors.errorSoft,
    justifyContent: 'center',
  },
  symptomText: {
    fontSize: 12,
    lineHeight: 20,
    color: Colors.error,
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
  },
  photos: {
    flexDirection: 'row',
    gap: 8,
  },
  photo: {
    width: 84,
    height: 84,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 28,
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stepLabel: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  stepTime: {
    fontSize: 13,
    lineHeight: 20,
  },
});
