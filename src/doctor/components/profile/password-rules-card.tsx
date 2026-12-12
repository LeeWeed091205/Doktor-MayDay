import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

import type { ChangePasswordRuleResult } from '@/doctor/components/profile/change-password-rules';

/**
 * Rule list of BS-61. A met rule is a green tick; an unmet one turns into a red cross only once its field has text,
 * before that it is the grey outline tick BS-04 uses. The icon shape and the spoken state carry the result, not colour.
 */
export function PasswordRulesCard({ rules }: { rules: ChangePasswordRuleResult[] }) {
  return (
    <View style={styles.card}>
      {rules.map((rule) => {
        const failed = !rule.passed && rule.touched;
        return (
          <View
            key={rule.label}
            accessible
            accessibilityLabel={`${rule.label}: ${rule.passed ? 'đã đạt' : 'chưa đạt'}`}
            style={styles.rule}>
            <AntIcon
              name={rule.passed ? 'CheckCircleFilled' : failed ? 'CloseCircleFilled' : 'CheckCircleOutlined'}
              size={16}
              color={rule.passed ? Colors.success : failed ? Colors.error : Colors.inkTertiary}
            />
            <ThemedText themeColor={failed ? 'error' : 'inkSecondary'} style={styles.text}>
              {rule.label}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.fillQuaternary,
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  text: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
  },
});
