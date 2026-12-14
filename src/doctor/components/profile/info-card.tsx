import { StyleSheet, View } from 'react-native';

import type { DoctorProfile } from '@/doctor/api/profile';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/**
 * The three read-only fields of BS-60 and the note that the hospital administrator assigns them. A field without a value
 * (the backend has no staff code) is not shown.
 */
export function InfoCard({ profile }: { profile: DoctorProfile }) {
  const rows = [
    { label: 'Khoa / phòng', value: profile.department },
    { label: 'Vai trò', value: profile.role },
    { label: 'Mã nhân viên', value: profile.staffId },
  ].filter((row) => row.value);

  return (
    <View style={styles.card}>
      {rows.map((row) => (
        <View key={row.label} style={styles.row}>
          <ThemedText themeColor="inkTertiary" style={styles.label}>
            {row.label}
          </ThemedText>
          <ThemedText style={styles.value}>{row.value}</ThemedText>
        </View>
      ))}
      <View style={styles.note}>
        <AntIcon name="LockOutlined" size={12} color={Colors.inkTertiary} />
        <ThemedText themeColor="inkTertiary" style={styles.noteText}>
          Do quản trị viên bệnh viện cấp, không sửa được
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: Colors.fillQuaternary,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  label: {
    fontSize: 14,
    lineHeight: 22,
  },
  value: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 500,
    textAlign: 'right',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 20,
  },
});
