import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { WorklistItem } from '@/doctor/api/worklist';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { initials, recordMeta } from '@/doctor/components/worklist/format';
import { avatarColors } from '@/doctor/components/worklist/record-card';
import { Colors } from '@/shared/constants/theme';

const CONSEQUENCES: { icon: AntIconName; text: string }[] = [
  { icon: 'SwapRightOutlined', text: 'Trạng thái chuyển từ Chờ nhận sang Đang xử lý' },
  { icon: 'UserOutlined', text: 'Bạn trở thành bác sĩ phụ trách, bác sĩ khác không nhận được hồ sơ này' },
  { icon: 'FormOutlined', text: 'Mở bệnh án để bắt đầu điền' },
];

type AcceptSheetProps = {
  record: WorklistItem;
  now: Date;
  loading: boolean;
  /** Set when the last attempt failed for a reason other than a conflict. */
  error?: { title: string; message: string };
  onCancel: () => void;
  onAccept: () => void;
};

/** BS-12: bottom sheet over a dimmed screen asking the doctor to confirm taking the record. */
export function AcceptSheet({ record, now, loading, error, onCancel, onAccept }: AcceptSheetProps) {
  const insets = useSafeAreaInsets();
  const avatar = avatarColors(record.status);
  const detailLine = [record.recordId, record.templateName].filter(Boolean).join(' · ');

  return (
    <View style={styles.overlay}>
      <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 18 }]}>
        <View style={styles.handle} />
        <ThemedText accessibilityRole="header" style={styles.title}>
          Nhận hồ sơ này?
        </ThemedText>
        <View style={styles.divider} />

        <View style={styles.patient}>
          <View style={[styles.avatar, { backgroundColor: avatar.background }]}>
            <ThemedText style={[styles.avatarText, { color: avatar.text }]}>{initials(record.patientName)}</ThemedText>
          </View>
          <View style={styles.patientText}>
            <ThemedText style={styles.name}>{record.patientName}</ThemedText>
            <ThemedText themeColor="inkSecondary" style={styles.meta}>
              {recordMeta(record, now)}
            </ThemedText>
            <ThemedText themeColor="inkSecondary" style={styles.meta}>
              {detailLine}
            </ThemedText>
          </View>
        </View>

        <View style={styles.consequences}>
          {CONSEQUENCES.map((item) => (
            <View key={item.text} style={styles.consequence}>
              <View style={styles.consequenceIcon}>
                <AntIcon name={item.icon} size={16} color={Colors.primary} />
              </View>
              <ThemedText style={styles.consequenceText}>{item.text}</ThemedText>
            </View>
          ))}
        </View>

        {error ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={error.title} message={error.message} /> : null}

        <View style={styles.actions}>
          <View style={styles.action}>
            <Button label="Huỷ" variant="secondary" shape="pill" disabled={loading} onPress={onCancel} />
          </View>
          <View style={styles.action}>
            <Button label="Nhận hồ sơ" shape="pill" loading={loading} onPress={onAccept} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    backgroundColor: Colors.mask,
  },
  sheet: {
    gap: 16,
    paddingTop: 12,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.background,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.fill,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
  },
  patient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  patientText: {
    flex: 1,
    gap: 2,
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
  consequences: {
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  consequence: {
    flexDirection: 'row',
    gap: 8,
  },
  consequenceIcon: {
    paddingTop: 3,
  },
  consequenceText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  action: {
    flex: 1,
  },
});
