import { Pressable, StyleSheet, View } from 'react-native';

import { recordCode, RECORD_STATUS_LABEL, type MedicalRecordSummary } from '@/doctor/api/medical-records';
import { RecordStatusTag, RecordTypeTag } from '@/doctor/components/medical-record/record-tags';
import { initials } from '@/doctor/components/worklist/format';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

type RecordRowProps = {
  record: MedicalRecordSummary;
  onPress: () => void;
};

/** One record of D1, drawn like a card of the old worklist: avatar, patient name, type and status, then the record code. */
export function RecordRow({ record, onPress }: RecordRowProps) {
  const name = record.patientName || 'Bệnh nhân chưa có tên';
  const statusLabel = record.status ? RECORD_STATUS_LABEL[record.status] : '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, statusLabel, recordCode(record.id)].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.top}>
        <View style={styles.avatar}>
          <ThemedText style={styles.avatarText}>{initials(name)}</ThemedText>
        </View>
        <View style={styles.identity}>
          <ThemedText numberOfLines={1} style={styles.name}>
            {name}
          </ThemedText>
          <View style={styles.tags}>
            <RecordTypeTag type={record.type} />
            <RecordStatusTag status={record.status} />
          </View>
        </View>
      </View>
      <View style={styles.footer}>
        <ThemedText themeColor="inkTertiary" style={styles.footerText}>
          {recordCode(record.id)}
        </ThemedText>
        <ThemedText themeColor="inkTertiary" style={styles.footerText}>
          Mã BN {record.patientId}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    // Same shadow as the worklist card: 0 4px 16px rgba(0,0,0,0.06).
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  pressed: {
    opacity: 0.85,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  avatarText: {
    color: Colors.primary,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  identity: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  name: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
  },
  footerText: {
    fontSize: 13,
    lineHeight: 20,
  },
});
