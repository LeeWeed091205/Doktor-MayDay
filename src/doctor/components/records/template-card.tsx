import { Pressable, StyleSheet, View } from 'react-native';

import type { RecordTemplate } from '@/doctor/api/records';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

type TemplateCardProps = {
  template: RecordTemplate;
  selected: boolean;
  onPress: () => void;
};

/** One template of BS-30: radio, name with version tag, description, meta. A view-only template is dimmed and disabled. */
export function TemplateCard({ template, selected, onPress }: TemplateCardProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: !template.available }}
      accessibilityLabel={`${template.name} ${template.version}`}
      disabled={!template.available}
      onPress={onPress}
      style={[styles.card, selected ? styles.cardSelected : styles.cardIdle, !template.available && styles.dimmed]}>
      <View style={[styles.radio, selected ? styles.radioSelected : styles.radioIdle]} />
      <View style={styles.text}>
        <View style={styles.head}>
          <ThemedText style={styles.name}>{template.name}</ThemedText>
          <View style={styles.version}>
            <ThemedText themeColor="primary" style={styles.versionText}>
              {template.version}
            </ThemedText>
          </View>
        </View>
        <ThemedText themeColor="inkSecondary" style={styles.description}>
          {template.description}
        </ThemedText>
        <ThemedText themeColor="inkTertiary" style={styles.meta}>
          {template.meta}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: Radius.card,
    backgroundColor: Colors.background,
  },
  cardSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  cardIdle: {
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  dimmed: {
    opacity: 0.5,
  },
  radio: {
    width: 22,
    height: 22,
    marginTop: 2,
    borderRadius: 11,
  },
  radioSelected: {
    borderWidth: 7,
    borderColor: Colors.primary,
  },
  // ASSUMPTION [Unverified]: the design uses `--ant-color-border` (not defined there); `fill` is the closest token.
  radioIdle: {
    borderWidth: 1.5,
    borderColor: Colors.fill,
  },
  text: {
    flex: 1,
    gap: 4,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  version: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: Radius.tag,
    backgroundColor: Colors.primarySoft,
  },
  versionText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
  },
  meta: {
    fontSize: 13,
    lineHeight: 20,
  },
});
