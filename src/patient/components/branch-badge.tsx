import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { RecordTag } from '@/shared/components/records/record-tag';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { BRANCH_LABEL, type IntakeBranch } from '@/patient/logic/branching';

/** BN-15: the card that says which branch the system recorded as soon as the 6-week question is answered. */
export function BranchBadge({ branch }: { branch: IntakeBranch }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.card}>
      <View style={styles.tile}>
        <AntIcon name="BranchesOutlined" size={22} color={Colors.success} />
      </View>
      <View style={styles.text}>
        <View style={styles.eyebrowRow}>
          <ThemedText themeColor="success" style={styles.eyebrow}>
            HỆ THỐNG GHI NHẬN
          </ThemedText>
          <RecordTag label="Auto" tone="cyan" />
        </View>
        <ThemedText style={styles.name}>{BRANCH_LABEL[branch]}</ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.hint}>
          Tiếp tục Bước 3 trước khi vào bộ câu hỏi riêng.
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 18,
    backgroundColor: Colors.successSoft,
  },
  tile: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.background,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eyebrow: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.6,
  },
  name: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  hint: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});
