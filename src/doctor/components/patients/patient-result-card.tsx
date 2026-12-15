import { Pressable, StyleSheet, View } from 'react-native';

import type { PatientSummary } from '@/doctor/api/patients';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { genderLabel } from '@/doctor/components/patients/format';
import { ThemedText } from '@/shared/components/themed-text';
import { formatDate, initials } from '@/doctor/components/worklist/format';
import { Colors, Radius } from '@/shared/constants/theme';

type PatientResultCardProps = {
  patient: PatientSummary;
  onPress: () => void;
};

/** One search result of BS-20: initials, name, "Giới · Sinh năm · SĐT che", "Tạo dd/mm/yyyy" and a chevron. */
export function PatientResultCard({ patient, onPress }: PatientResultCardProps) {
  // A field the backend does not send is left out of the line (BE-3).
  const meta = [
    genderLabel(patient.gender),
    patient.birthDate ? `Sinh ${patient.birthDate.slice(0, 4)}` : patient.birthYear ? `Sinh ${patient.birthYear}` : '',
    patient.phoneMasked ?? '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${patient.name}, ${meta}`}
      onPress={onPress}
      style={styles.card}>
      <View style={styles.avatar}>
        <ThemedText themeColor="primary" style={styles.avatarText}>
          {initials(patient.name)}
        </ThemedText>
      </View>
      <View style={styles.text}>
        <ThemedText style={styles.name}>{patient.name}</ThemedText>
        <ThemedText style={styles.meta}>{meta}</ThemedText>
        {patient.createdAt ? (
          <ThemedText themeColor="inkTertiary" style={styles.since}>
            Tạo {formatDate(patient.createdAt)}
          </ThemedText>
        ) : null}
      </View>
      <AntIcon name="RightOutlined" size={16} color={Colors.inkTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    // Design: 0 4px 16px rgba(0,0,0,0.06).
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  avatarText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  meta: {
    fontSize: 14,
    lineHeight: 22,
  },
  since: {
    fontSize: 13,
    lineHeight: 20,
  },
});
