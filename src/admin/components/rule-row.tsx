import { Pressable, StyleSheet, View } from 'react-native';

import type { RuleSummary } from '@/admin/api/rules';
import { StatusBadge } from '@/shared/components/ui/status-badge';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type RuleRowProps = {
  rule: RuleSummary;
  /** Only a rule with a detail screen is a button and shows the chevron. */
  onPress?: () => void;
};

/**
 * One safety standard of AD-40: a red 40 px code tile, the description and the scope. A scope that is not "all facilities"
 * is a warning badge, so the state is told by words and not by colour alone.
 * ASSUMPTION [Inference]: the design draws a switch at the right of every row. No text of the SPEC says what it turns on or off
 * (the on/off per facility is AD-41), so it is not drawn; a chevron marks the rows that open a detail.
 */
export function RuleRow({ rule, onPress }: RuleRowProps) {
  const partial = rule.scopeLabel !== 'Tất cả cơ sở';
  const label = `${rule.code}. ${rule.description}. ${rule.scopeLabel}`;

  const body = (
    <>
      <View style={styles.tile}>
        <ThemedText themeColor="error" style={styles.code}>
          {rule.code}
        </ThemedText>
      </View>
      <View style={styles.text}>
        <ThemedText style={styles.description}>{rule.description}</ThemedText>
        {partial ? (
          <StatusBadge label={rule.scopeLabel} tone="warning" />
        ) : (
          <ThemedText themeColor="inkTertiary" style={styles.scope}>
            {rule.scopeLabel}
          </ThemedText>
        )}
      </View>
      {onPress ? (
        <ThemedText themeColor="inkTertiary" style={styles.chevron}>
          ›
        </ThemedText>
      ) : null}
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} style={styles.row}>
        {body}
      </View>
    );
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.row}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Design: white card, 16 radius, 1 px border, padding 12 14, gap 12.
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.errorSoft,
  },
  code: {
    fontSize: 13,
    fontWeight: 700,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  scope: {
    fontSize: 12,
    fontWeight: 400,
  },
  chevron: {
    alignSelf: 'center',
    fontSize: 20,
  },
});
