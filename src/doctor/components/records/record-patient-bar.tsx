import { StyleSheet, View } from 'react-native';

import type { RecordPatient } from '@/doctor/api/records';
import { ThemedText } from '@/shared/components/themed-text';
import { ageFrom, formatDate, initials } from '@/doctor/components/worklist/format';
import { StatusTag } from '@/doctor/components/worklist/record-card';
import { Colors } from '@/shared/constants/theme';

export type RecordPatientBadge = 'in_progress' | 'completed' | 'no-record';

type RecordPatientBarProps = {
  patient: RecordPatient;
  now: Date;
  badge: RecordPatientBadge;
};

/** The patient strip under the header of every record screen: avatar, "name · gender · age", "code · Sinh date", status. */
export function RecordPatientBar({ patient, now, badge }: RecordPatientBarProps) {
  const age = ageFrom(patient.birthDate, now);
  const line = [patient.name, patient.gender, age === undefined ? undefined : `${age} tuổi`].filter(Boolean).join(' · ');
  const birth = formatDate(patient.birthDate);
  const meta = [patient.code, birth ? `Sinh ${birth}` : undefined].filter(Boolean).join(' · ');

  return (
    <View style={styles.bar}>
      <View style={styles.avatar}>
        <ThemedText style={styles.avatarText}>{initials(patient.name)}</ThemedText>
      </View>
      <View style={styles.text}>
        <ThemedText numberOfLines={1} style={styles.name}>
          {line}
        </ThemedText>
        <ThemedText themeColor="inkSecondary" numberOfLines={1} style={styles.meta}>
          {meta}
        </ThemedText>
      </View>
      {badge === 'no-record' ? (
        <View style={styles.noRecord}>
          <ThemedText style={styles.noRecordText}>Chưa có hồ sơ</ThemedText>
        </View>
      ) : (
        <StatusTag status={badge} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.warningSoft,
  },
  avatarText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
    color: Colors.warning,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  meta: {
    fontSize: 12,
    lineHeight: 18,
  },
  noRecord: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.tagOrangeBorder,
    backgroundColor: Colors.warningSoft,
  },
  noRecordText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 500,
    color: Colors.warning,
  },
});
