import { StyleSheet, View } from 'react-native';

import type { WorklistItem } from '@/doctor/api/worklist';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { ageFrom, formatDate, formatDateTime, initials } from '@/doctor/components/worklist/format';
import { avatarColors, StatusTag } from '@/doctor/components/worklist/record-card';
import { Colors, Radius } from '@/shared/constants/theme';

type RecordDetailProps = {
  item: WorklistItem;
  now: Date;
};

/** Body of BS-11: patient card, three counters, record information and what the patient reported. */
export function RecordDetail({ item, now }: RecordDetailProps) {
  const avatar = avatarColors(item.status);
  const age = ageFrom(item.birthDate, now);
  const birth = formatDate(item.birthDate);
  const patientLine = [item.patientCode, item.gender, birth ? `${birth}${age === undefined ? '' : ` (${age} tuổi)`}` : undefined]
    .filter(Boolean)
    .join(' · ');
  const reported = item.selfReported ?? [];

  const stats: { icon: AntIconName; value: string; label: string }[] = [
    { icon: 'HistoryOutlined', value: String(item.previousVisits ?? 0), label: 'Lần khám trước' },
    { icon: 'LineChartOutlined', value: item.latestUas7 === undefined ? '–' : String(item.latestUas7), label: 'UAS7 gần nhất' },
    { icon: 'PictureOutlined', value: String(item.selfReportedPhotos ?? 0), label: 'Ảnh tự gửi' },
  ];

  return (
    <View style={styles.root}>
      <View style={styles.patientCard}>
        <View style={[styles.avatar, { backgroundColor: avatar.background }]}>
          <ThemedText style={[styles.avatarText, { color: avatar.text }]}>{initials(item.patientName)}</ThemedText>
        </View>
        <View style={styles.patientText}>
          <ThemedText style={styles.name}>{item.patientName}</ThemedText>
          {patientLine ? (
            <ThemedText themeColor="inkSecondary" style={styles.meta}>
              {patientLine}
            </ThemedText>
          ) : null}
          {item.phoneMasked ? (
            <ThemedText themeColor="inkSecondary" style={styles.meta}>
              SĐT {item.phoneMasked}
            </ThemedText>
          ) : null}
        </View>
      </View>

      <View style={styles.stats}>
        {stats.map((stat) => (
          <View key={stat.label} accessible accessibilityLabel={`${stat.label}: ${stat.value}`} style={styles.stat}>
            <AntIcon name={stat.icon} size={20} color={Colors.primary} />
            <ThemedText themeColor="primary" style={styles.statValue}>
              {stat.value}
            </ThemedText>
            <ThemedText themeColor="inkSecondary" style={styles.statLabel}>
              {stat.label}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
          Thông tin hồ sơ
        </ThemedText>
        <View style={styles.rows}>
          <InfoRow label="Mã hồ sơ" value={item.recordId} />
          <View style={styles.row}>
            <ThemedText themeColor="inkTertiary" style={styles.rowText}>
              Trạng thái
            </ThemedText>
            <StatusTag status={item.status} />
          </View>
          <InfoRow label="Mẫu bệnh án" value={item.templateName} />
          <InfoRow label="Người tạo" value={item.createdBy} />
          <InfoRow label="Bác sĩ được gán" value={item.assignedDoctor} />
          <InfoRow label="Ngày tạo" value={formatDateTime(item.createdAt)} />
        </View>
      </View>

      {reported.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.reportedHead}>
            <ThemedText accessibilityRole="header" style={[styles.sectionTitle, styles.reportedTitle]}>
              Bệnh nhân tự khai
            </ThemedText>
            <View style={styles.purpleTag}>
              <ThemedText style={styles.purpleTagText}>Bệnh nhân tự khai</ThemedText>
            </View>
          </View>
          <View style={styles.reportedList}>
            {reported.map((entry) => (
              <View key={entry.label} style={styles.reportedRow}>
                <ThemedText themeColor="inkSecondary" style={styles.rowText}>
                  {entry.label}
                </ThemedText>
                <ThemedText style={[styles.rowText, styles.reportedValue]}>{entry.value}</ThemedText>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value?: string }) {
  if (!value) {
    return null;
  }
  return (
    <View style={styles.row}>
      <ThemedText themeColor="inkTertiary" style={styles.rowText}>
        {label}
      </ThemedText>
      <ThemedText style={[styles.rowText, styles.rowValue]}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 16,
  },
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    // Design: 0 4px 16px rgba(0,0,0,0.06) on a card with no fill. No `elevation`: on Android it paints the shadow
    // through the transparent card, so Android shows no shadow here (deliberate deviation).
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 600,
  },
  patientText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  meta: {
    fontSize: 13,
    lineHeight: 20,
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 12,
    backgroundColor: Colors.fillQuaternary,
  },
  statValue: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  statLabel: {
    fontSize: 12,
    lineHeight: 18,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  rows: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  rowText: {
    fontSize: 14,
    lineHeight: 22,
  },
  rowValue: {
    flexShrink: 1,
    fontWeight: 500,
    textAlign: 'right',
  },
  reportedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reportedTitle: {
    flex: 1,
  },
  // Ant "purple" tag: ASSUMPTION [Unverified] it uses the Ant v5 default colours.
  purpleTag: {
    paddingHorizontal: 7,
    borderRadius: Radius.tag,
    borderWidth: 1,
    borderColor: Colors.tagPurpleBorder,
    backgroundColor: Colors.tagPurpleBg,
  },
  purpleTagText: {
    fontSize: 12,
    lineHeight: 20,
    color: Colors.tagPurpleText,
  },
  reportedList: {
    paddingVertical: 4,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: Colors.fillQuaternary,
  },
  reportedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  reportedValue: {
    flex: 1,
    fontWeight: 500,
    textAlign: 'right',
  },
});
